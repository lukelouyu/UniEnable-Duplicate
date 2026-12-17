// Acceptance harness: talks to a PRIVATE Django started by private-api/launch_private_api.py.
// It uses the app's real API client (src/api.ts) over real HTTP, so a pass here means the app
// and Luke's server agree. It only covers the API half of a REAL_USER_E2E.md check: the phone
// half (screen, reader, text size) still needs a device run.
//
// Safety: requests may only go to a loopback origin (127.0.0.1 / localhost). The live API is
// refused, whatever QA_API_URL says.
import { createApiClient, type FetchInit, type FetchLike, type FetchResponseLike } from '../src/api';
import type { Activity, NewActivity } from '../src/types';

// Node's own modules, typed by hand: the app's tsconfig has no Node types (and none are added).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync, writeFileSync } = require('fs') as {
  readFileSync(path: string, encoding: 'utf-8'): string;
  writeFileSync(path: string, data: string, encoding: 'utf-8'): void;
};
const randomUUID = (): string => (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto.randomUUID();

/** The spec's frozen time: Wed 27 Jan 2027 07:30 SGT. */
export const FROZEN = '2027-01-27T07:30:00+08:00';

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]']);

/** The private server's origin. Throws (so the run is BLOCKED, never passed) if it isn't loopback. */
export function apiOrigin(): string {
  const origin = process.env.QA_API_URL ?? 'http://127.0.0.1:3001';
  const url = new URL(origin);
  if (!LOOPBACK.has(url.hostname)) {
    throw new Error(`BLOCKED: QA_API_URL must be a private loopback server, not ${url.hostname}`);
  }
  return url.origin;
}

/** The clock file the private server reads on every request. */
function clockFile(): string {
  const file = process.env.QA_CLOCK_FILE;
  if (!file) {
    throw new Error('BLOCKED: set QA_CLOCK_FILE to the --clock-file given to launch_private_api.py');
  }
  return file;
}

/** Sets the server clock, e.g. setClock('2027-01-27T09:01:00+08:00'). */
export function setClock(iso: string): void {
  writeFileSync(clockFile(), iso, 'utf-8');
}

/** The server clock as written in the clock file. */
export function readClock(): string {
  return readFileSync(clockFile(), 'utf-8').trim();
}

/** One request as the harness saw it (for counting requests and checking headers). */
export interface SeenRequest { method: string; url: string; headers: Record<string, string> }

/**
 * A transport fault for one request (null = pass through). Injected between api.ts and fetch:
 * - offline: nothing is sent; fetch fails as if there were no network.
 * - delay: nothing is sent; the answer never comes, so api.ts times out.
 * - status-429 / status-500 / malformed-200: nothing is sent; a made-up answer comes back.
 * - lost-after-commit: the request IS sent and the server handles it; the answer is then lost.
 */
export type Fault = 'offline' | 'delay' | 'status-429' | 'status-500' | 'malformed-200' | 'lost-after-commit' | null;

/** A made-up answer for an injected fault. Never sent by the server. */
function fakeAnswer(status: number, text: string, headers: Record<string, string> = {}): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => text,
    headers: { get: (name: string) => headers[name] ?? null },
  } as unknown as FetchResponseLike;
}

/** Node's fetch, limited to the private origin, recording every request; applies `faults` in order. */
function guardedFetch(seen: SeenRequest[], faults: Fault[]): FetchLike {
  const origin = apiOrigin();
  const queue = [...faults];
  return async (url: string, init: FetchInit): Promise<FetchResponseLike> => {
    if (new URL(url).origin !== origin) {
      throw new Error(`Harness refused a request outside the private API: ${url}`);
    }
    seen.push({ method: init.method, url, headers: { ...init.headers } });
    const fault = queue.shift() ?? null;
    switch (fault) {
      case 'offline': throw new TypeError('fetch failed (injected: offline)');
      case 'delay': return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted (injected: delay)')));
      });
      case 'status-429': return fakeAnswer(429, JSON.stringify({ error: 'Too many requests (injected)' }), { 'Retry-After': '1' });
      case 'status-500': return fakeAnswer(500, JSON.stringify({ error: 'Server error (injected)' }));
      case 'malformed-200': return fakeAnswer(200, JSON.stringify({ items: 'not a list (injected)' }));
      case 'lost-after-commit': {
        const res = await fetch(url, init);
        await res.text(); // the server has finished; the phone never sees this answer
        throw new TypeError('fetch failed (injected: answer lost after commit)');
      }
      default: return fetch(url, init);
    }
  };
}

/** Options for a test phone. */
export interface PhoneOptions {
  /** One fault per request, in order; requests past the end pass through. */
  faults?: Fault[];
  /** api.ts timeout for this phone (ms). Default: the app's own. */
  timeoutMs?: number;
}

/** A test phone: its own device ID (so its data is isolated), the app's client, and its requests. */
export function newPhone(label: string, getDeviceId?: () => Promise<string>, options: PhoneOptions = {}) {
  const deviceId = `qa-${label}-${randomUUID()}`.slice(0, 64);
  const seen: SeenRequest[] = [];
  const api = createApiClient({
    baseUrl: apiOrigin(),
    getDeviceId: getDeviceId ?? (async () => deviceId),
    fetch: guardedFetch(seen, options.faults ?? []),
    ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
  });
  return { deviceId, api, seen };
}

/** A raw request with exactly the headers given (e.g. none), for checks the app client can't make. */
export async function raw(method: string, path: string, headers: Record<string, string> = {}, body?: unknown) {
  const init: RequestInit = { method, headers: { ...headers } };
  if (body !== undefined) {
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${apiOrigin()}${path}`, init);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) as unknown : null };
}

/** Fails with BLOCKED unless the private server answers its health check. */
export async function requirePrivateApi(): Promise<void> {
  try {
    const res = await raw('GET', '/api/health');
    if (res.status !== 200) throw new Error(`status ${res.status}`);
  } catch (cause) {
    throw new Error(`BLOCKED: private API not reachable at ${apiOrigin()} (${String(cause)})`);
  }
  // Prove the server reads OUR clock file. On Windows two servers can both listen on one port,
  // and a different one (its own clock, or the real time) would make every clock-based check
  // test the wrong thing. Probe: at 00:00 on 28 Jan, planning 27 Jan must be refused (400).
  const before = readClock();
  setClock('2027-01-28T00:00:00+08:00');
  let status: number;
  try {
    status = (await raw('POST', '/api/plan', { 'X-Device-Id': 'qa-clock-probe-0001' }, { date: '2027-01-27' })).status;
  } finally {
    setClock(before);
  }
  if (status !== 400) {
    throw new Error(`BLOCKED: the server at ${apiOrigin()} does not follow the clock file ${clockFile()} (probe gave ${status}, expected 400). Is another server on this port?`);
  }
}

/** Readback: an independent GET of one phone's activities for an inclusive date range. */
export async function readback(phone: ReturnType<typeof newPhone>, from: string, to = from): Promise<Activity[]> {
  return (await phone.api.activities({ from, to })).items;
}

/** POSTs each named seed separately and gives back the created items by key. */
export async function seed<K extends string>(
  phone: ReturnType<typeof newPhone>,
  values: Record<K, NewActivity>,
): Promise<Record<K, Activity>> {
  const out = {} as Record<K, Activity>;
  for (const key of Object.keys(values) as K[]) {
    out[key] = (await phone.api.createActivity(values[key])).item;
  }
  return out;
}
