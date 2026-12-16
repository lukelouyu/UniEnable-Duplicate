// M11: a small in-memory stand-in for Luke's Django API, used as the `fetch` of a real api.ts
// client. Whole-app journey tests then run through every layer the app really uses:
//   screen → service → api.ts (headers, timeout, errors, answer checks) → this fake.
// It follows API.md's shapes and status codes for the routes the MVP uses. It is NOT the real
// planner: Plan my day just lines up today's open flexible tasks from 09:00, 30 minutes each.
// Tasks are kept per X-Device-Id, like the API, so two "phones" never see each other's tasks.
// Synthetic data only. No network.
import type { FetchInit, FetchLike, FetchResponseLike } from '../../src/api';
import { priorityScoreOf } from '../../src/services/mockActivityService';
import type { Activity, Phrase } from '../../src/types';
import { SEED_PHRASES } from '../fixtures/phrases';
import { jsonResponse, type FakeReply } from './fakeFetch';

/** One request the fake received. */
export interface ServerRequest {
  method: string;
  path: string;
  deviceId: string | null;
  body: unknown;
}

/** The fake server and ways to steer it from a test. */
export interface FakeServer {
  /** Pass this to createApiClient. */
  fetch: FetchLike;
  /** Every request, in order (including ones answered by an injected fault). */
  readonly requests: ServerRequest[];
  /** The tasks stored for a device (copies). */
  tasksOf(deviceId: string): Activity[];
  /** Stores a task for a device, as if another phone or an earlier session had added it. */
  seed(deviceId: string, task: Partial<Activity> & { name: string; date: string }): Activity;
  /** The next request gets this reply instead of the normal answer ('hang' waits for the timeout). */
  failNext(reply: FakeReply): void;
  /** While true, every request fails as if the phone were offline. */
  offline: boolean;
  /** Requests matching method + path prefix, e.g. count('POST', '/api/activities'). */
  count(method: string, pathPrefix: string): number;
}

/** What the fake remembers about a plan it made: the open tasks it was made from. */
interface MadePlan { date: string; ids: string; }

/**
 * Makes the fake server.
 * @param phrases - The phrase cards GET /api/phrases gives.
 * @returns The server.
 */
export function createFakeServer(phrases: readonly Phrase[] = SEED_PHRASES): FakeServer {
  const store = new Map<string, Activity[]>();
  const requests: ServerRequest[] = [];
  const faults: FakeReply[] = [];
  const plans: MadePlan[] = [];
  let nextId = 1;

  const tasks = (device: string): Activity[] => {
    if (!store.has(device)) store.set(device, []);
    return store.get(device) as Activity[];
  };

  function create(device: string, input: Partial<Activity> & { name: string; date: string }): Activity {
    const base = {
      startTime: '08:00', endTime: '22:00', demand: 'MEDIUM' as const, importance: null, urgency: null, commitment: null, ...input,
    };
    const task: Activity = {
      ...base, id: `srv-${nextId}`, completed: false, priorityScore: priorityScoreOf(base),
    } as Activity;
    nextId += 1;
    tasks(device).push(task);
    return task;
  }

  /** The open flexible tasks a plan for `date` is made from, as a comparable key. */
  const openIds = (device: string, date: string) => tasks(device)
    .filter((t) => t.date === date && !t.completed && t.durationMin !== undefined)
    .map((t) => t.id).sort().join(',');

  const error = (status: number, message: string) => jsonResponse(status, { error: message });

  function handle(method: string, url: URL, device: string | null, body: unknown): FetchResponseLike {
    const path = url.pathname;
    if (method === 'GET' && path === '/api/phrases') return jsonResponse(200, { items: phrases });
    if (!device) return error(400, 'Missing X-Device-Id header.');
    const mine = tasks(device);

    if (path === '/api/activities' && method === 'GET') {
      const from = url.searchParams.get('from') ?? '0000-00-00';
      const to = url.searchParams.get('to') ?? '9999-99-99';
      const items = mine.filter((t) => t.date >= from && t.date <= to)
        .sort((a, b) => (b.priorityScore ?? -1) - (a.priorityScore ?? -1));
      return jsonResponse(200, { items });
    }
    if (path === '/api/activities' && method === 'POST') {
      return jsonResponse(201, { item: create(device, body as Activity) });
    }
    const match = /^\/api\/activities\/([^/]+)$/.exec(path);
    if (match) {
      const task = mine.find((t) => t.id === decodeURIComponent(match[1]));
      if (!task) return error(404, 'Activity not found.');
      if (method === 'PATCH') {
        Object.assign(task, body as object);
        return jsonResponse(200, { item: task });
      }
      if (method === 'DELETE') {
        mine.splice(mine.indexOf(task), 1);
        return jsonResponse(200, { deleted: true });
      }
    }
    if (path === '/api/plan' && method === 'POST') {
      const { date } = body as { date: string };
      const open = mine.filter((t) => t.date === date && !t.completed && t.durationMin !== undefined)
        .sort((a, b) => (b.priorityScore ?? -1) - (a.priorityScore ?? -1));
      const items = open.map((t, i) => {
        const start = 9 * 60 + i * 30;
        const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        return {
          id: t.id, name: t.name, start: hhmm(start), end: hhmm(start + 30), reason: `Priority ${t.priorityScore ?? 'not set'}`,
        };
      });
      plans.push({ date, ids: openIds(device, date) });
      return jsonResponse(200, {
        date, energyBudget: 15, energy: items.length * 3, overBudget: false, sensoryClose: false, items, missed: [], rounds: [],
      });
    }
    if (path === '/api/plan/adopt' && method === 'POST') {
      const { date, items } = body as { date: string; items: { id: string; start: string; end: string }[] };
      // Like the server, which recomputes the plan: if the open tasks changed, it's out of date.
      const sent = items.map((i) => i.id).sort().join(',');
      if (sent !== openIds(device, date)) {
        return error(409, 'Your tasks changed since this plan was made. Please make a new plan.');
      }
      items.forEach((i) => Object.assign(mine.find((t) => t.id === i.id) as Activity, { plannedStart: i.start, plannedEnd: i.end }));
      return jsonResponse(200, { items: mine.filter((t) => t.date === date) });
    }
    return error(404, 'Not found.');
  }

  const server: FakeServer = {
    requests,
    offline: false,
    tasksOf: (device) => tasks(device).map((t) => ({ ...t })),
    seed: (device, task) => ({ ...create(device, task) }),
    failNext: (reply) => { faults.push(reply); },
    count: (method, prefix) => requests.filter((r) => r.method === method && r.path.startsWith(prefix)).length,
    fetch: (rawUrl: string, init: FetchInit) => {
      const url = new URL(rawUrl);
      const body = init.body === undefined ? undefined : JSON.parse(init.body) as unknown;
      const device = init.headers['X-Device-Id'] ?? null;
      requests.push({
        method: init.method, path: url.pathname + url.search, deviceId: device, body,
      });
      if (server.offline) return Promise.reject(new TypeError('Network request failed'));
      const fault = faults.shift();
      if (fault === 'hang') {
        return new Promise((_, reject) => { init.signal.addEventListener('abort', () => reject(new Error('Aborted'))); });
      }
      if (fault instanceof Error) return Promise.reject(fault);
      if (fault) return Promise.resolve(fault);
      // Answer later, like a real server, so screens show their busy state in between.
      return new Promise((resolve) => { setTimeout(() => resolve(handle(init.method, url, device, body)), 0); });
    },
  };
  return server;
}
