// The ONLY file that talks to the API. Screens call these functions; they never call fetch themselves.
//
// `api` is the ready-made client the app uses. `createApiClient` makes another one with
// different parts (a fake fetch, a test device ID, a local server): that is how the tests
// check exactly what is sent, without touching the real server.
//
// Rules this file keeps:
// - X-Device-Id is added here, and only for task and plan requests. Phrases don't need it.
//   If the device ID isn't available, the request is NOT sent (ApiIdentityError).
// - Every answer is checked against types.ts at runtime (apiValidation.ts).
// - Nothing is retried automatically. Adding, changing, deleting and adopting a plan are not
//   safe to send twice; the caller decides what to do (see the error's `kind`).
import { appDeviceIdentity, appGenerateDeviceId } from './services/appDeviceIdentity';
import { generateRandomDeviceId } from './services/deviceIdentity';
import { normalizeApiBaseUrl, resolveApiBaseUrl } from './apiConfig';
import {
  API_MESSAGES,
  ApiIdentityError,
  ApiResponseError,
  ApiUnavailableError,
  errorFromResponse,
} from './apiErrors';
import {
  readDeleted, readItem, readItems, readActivity, readPhrase, readPlan,
} from './apiValidation';
import type {
  Activity, ActivityChanges, ActivityQuery, NewActivity, Phrase, Plan, PlanPreferences,
} from './types';

export {
  ApiError,
  ApiIdentityError,
  ApiRequestError,
  ApiResponseError,
  ApiUnavailableError,
} from './apiErrors';
export type { ApiErrorKind } from './apiErrors';
export { ApiConfigError } from './apiConfig';

/** The API link: EXPO_PUBLIC_API_URL from apps/mobile/.env.local, or else Luke's online API (see apiConfig.ts). */
export const API_BASE = resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);

/** Give up on a request after this many milliseconds. */
export const DEFAULT_TIMEOUT_MS = 8000;

/** The device ID format the API accepts in X-Device-Id. */
const DEVICE_ID = /^[A-Za-z0-9-]{8,64}$/;

/** The parts of a fetch Response that api.ts uses. The real `fetch` fits this. */
export interface FetchResponseLike {
  ok: boolean;
  status: number;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
}

/** What api.ts passes to fetch. */
export interface FetchInit {
  method: HttpMethod;
  headers: Record<string, string>;
  body?: string;
  signal: AbortSignal;
}

/** A fetch function. The real global `fetch` fits this; tests pass a fake. */
export type FetchLike = (url: string, init: FetchInit) => Promise<FetchResponseLike>;

/** The parts an API client is made from. */
export interface ApiClientOptions {
  /** The server origin, e.g. `http://127.0.0.1:3001`. Checked with normalizeApiBaseUrl. */
  baseUrl: string;
  /** Gives this phone's device ID. Called before each task or plan request; may reject. */
  getDeviceId: () => Promise<string>;
  /** The fetch to use. Default: the global fetch, looked up at request time. */
  fetch?: FetchLike;
  /** Milliseconds before a request gives up. Default: DEFAULT_TIMEOUT_MS. */
  timeoutMs?: number;
  /** Makes a random Idempotency-Key for each new task. Default: a random UUID from Web Crypto. */
  newIdempotencyKey?: () => string;
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

/** One request. `scoped` requests carry X-Device-Id; `public` ones never do. */
interface RequestSpec {
  method: HttpMethod;
  path: string;
  access: 'public' | 'scoped';
  body?: unknown;
  /** Sent as Idempotency-Key, so a resent create gives back the first task (DEF-004). */
  idempotencyKey?: string;
}

/**
 * Makes an API client.
 * @param options - The server, the device ID source, and optionally fetch and the timeout.
 * @returns The API functions, all sending to options.baseUrl.
 * @throws ApiConfigError if options.baseUrl isn't a valid origin.
 */
export function createApiClient(options: ApiClientOptions) {
  const baseUrl = normalizeApiBaseUrl(options.baseUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const doFetch: FetchLike = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
  const makeKey = options.newIdempotencyKey ?? (() => generateRandomDeviceId());

  /** A fresh key for one save, or none if no secure random source is available (the save still goes). */
  function idempotencyKey(): string | undefined {
    try {
      const key = makeKey();
      return DEVICE_ID.test(key) ? key : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Gets the device ID for a scoped request.
   * @throws ApiIdentityError if it isn't available or isn't in the API's format. Nothing is sent then.
   */
  async function deviceIdHeader(): Promise<string> {
    let id: string;
    try {
      id = await options.getDeviceId();
    } catch (cause) {
      throw new ApiIdentityError('identity-unavailable', API_MESSAGES.identity, { cause });
    }
    if (!DEVICE_ID.test(id)) {
      throw new ApiIdentityError('identity-unavailable', API_MESSAGES.identity);
    }
    return id;
  }

  /**
   * Sends one request and gives back its parsed JSON body.
   * Not retried. Resolves only for a 2xx answer with a JSON body.
   * @throws ApiIdentityError, ApiError, ApiUnavailableError or ApiResponseError (see apiErrors.ts).
   */
  async function send(spec: RequestSpec): Promise<unknown> {
    if (!spec.path.startsWith('/api/') || spec.path.includes('//')) {
      throw new Error(`api.ts: bad path ${spec.path}`); // a programming mistake, not a user error
    }
    // Built fresh for every request, so no caller can add, replace or leak a header.
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (spec.access === 'scoped') {
      headers['X-Device-Id'] = await deviceIdHeader();
    }
    if (spec.idempotencyKey) {
      headers['Idempotency-Key'] = spec.idempotencyKey;
    }
    const init: Omit<FetchInit, 'signal'> = { method: spec.method, headers };
    if (spec.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(spec.body);
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      let response: FetchResponseLike;
      let text: string;
      try {
        response = await doFetch(baseUrl + spec.path, { ...init, signal: controller.signal });
        text = await response.text();
      } catch (cause) {
        if (timedOut) {
          throw new ApiUnavailableError('timeout', API_MESSAGES.timeout, { cause });
        }
        throw new ApiUnavailableError('network', API_MESSAGES.network, { cause });
      }

      let body: unknown;
      let isJson = true;
      try {
        body = text ? JSON.parse(text) : undefined;
      } catch {
        isJson = false;
      }

      if (!response.ok) {
        throw errorFromResponse(response.status, isJson ? body : undefined, response.headers.get('Retry-After'));
      }
      if (!isJson || body === undefined) {
        throw new ApiResponseError('malformed-response', API_MESSAGES.malformed, { status: response.status });
      }
      return body;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Sends a request and checks its answer with a reader from apiValidation.ts.
   * @throws ApiResponseError if the reader rejects the answer.
   */
  async function sendAndRead<T>(spec: RequestSpec, read: (body: unknown) => T | null): Promise<T> {
    const body = await send(spec);
    const value = read(body);
    if (value === null) {
      throw new ApiResponseError('malformed-response', API_MESSAGES.malformed);
    }
    return value;
  }

  const taskPath = (id: string) => `/api/activities/${encodeURIComponent(id)}`;
  const items = <T>(read: (entry: unknown) => T | null) => (body: unknown) => {
    const list = readItems(body, read);
    return list ? { items: list } : null;
  };
  const item = (body: unknown) => {
    const activity = readItem(body);
    return activity ? { item: activity } : null;
  };

  return {
    // ---------- Tasks (need X-Device-Id) ----------

    /**
     * This phone's tasks. GET /api/activities.
     * @param query - Optional inclusive from/to dates (YYYY-MM-DD) and order.
     * @example api.activities({ from: today, to: nextWeek })
     */
    activities: (query: ActivityQuery = {}): Promise<{ items: Activity[] }> => {
      const params = (['from', 'to', 'order'] as const)
        .filter((key) => query[key])
        .map((key) => `${key}=${encodeURIComponent(String(query[key]))}`);
      const path = `/api/activities${params.length ? `?${params.join('&')}` : ''}`;
      return sendAndRead({ method: 'GET', path, access: 'scoped' }, items(readActivity));
    },

    /**
     * Adds a task. POST /api/activities, with a new Idempotency-Key for each call: if the network
     * resends this request, the server gives back the same task (200) instead of a second one.
     * Calling it again is a new task. On an uncertain failure, reload the list.
     */
    createActivity: (task: NewActivity): Promise<{ item: Activity }> => sendAndRead(
      {
        method: 'POST', path: '/api/activities', access: 'scoped', body: task, idempotencyKey: idempotencyKey(),
      },
      item,
    ),

    /** Sets a task done (true) or not done (false). PATCH with `{ completed }`: a set, not a toggle. */
    updateCompleted: (id: string, completed: boolean): Promise<{ item: Activity }> => sendAndRead(
      {
        method: 'PATCH', path: taskPath(id), access: 'scoped', body: { completed },
      },
      item,
    ),

    /** Changes a task: send only what changes, e.g. `api.updateActivity(id, { name: 'Essay draft' })`. */
    updateActivity: (id: string, changes: ActivityChanges): Promise<{ item: Activity }> => sendAndRead(
      {
        method: 'PATCH', path: taskPath(id), access: 'scoped', body: changes,
      },
      item,
    ),

    /** Deletes a task for good. DELETE /api/activities/:id. A second delete gives a 404 ApiError. */
    deleteActivity: (id: string): Promise<{ deleted: boolean }> => sendAndRead(
      { method: 'DELETE', path: taskPath(id), access: 'scoped' },
      (body) => (readDeleted(body) ? { deleted: true } : null),
    ),

    // ---------- Plan my day (need X-Device-Id) ----------

    /** Plan my day. POST /api/plan. Saves nothing. */
    plan: (date: string, preferences: PlanPreferences = {}): Promise<Plan> => sendAndRead(
      {
        method: 'POST', path: '/api/plan', access: 'scoped', body: { date, preferences },
      },
      readPlan,
    ),

    /**
     * "Use this plan". POST /api/plan/adopt. Gives back ALL of that day's tasks.
     * Throws ApiError with kind 'conflict' (409) if the plan is out of date: show it and offer a new plan.
     */
    adoptPlan: (plan: Plan): Promise<{ items: Activity[] }> => sendAndRead(
      {
        method: 'POST',
        path: '/api/plan/adopt',
        access: 'scoped',
        body: {
          date: plan.date,
          preferences: { energyBudget: plan.energyBudget },
          items: plan.items.map(({ id, start, end }) => ({ id, start, end })),
        },
      },
      items(readActivity),
    ),

    // ---------- Talk (public: no X-Device-Id) ----------

    /** The Talk phrase cards, in the API's order. GET /api/phrases. */
    phrases: (): Promise<{ items: Phrase[] }> => sendAndRead({ method: 'GET', path: '/api/phrases', access: 'public' }, items(readPhrase)),
  };
}

/** An API client: what createApiClient gives back. */
export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * The app's API client: Luke's API (or EXPO_PUBLIC_API_URL), with this phone's device ID from the
 * fail-closed DeviceIdentityService (M6; same storage key as the old deviceId.ts).
 */
export const api: ApiClient = createApiClient({
  baseUrl: API_BASE, getDeviceId: () => appDeviceIdentity.getDeviceId(), newIdempotencyKey: appGenerateDeviceId,
});
