// Contract tests for api.ts (M0-FR01, FR02, FR03, FR05, FR10), against a fake fetch.
// They check what is SENT (method, URL, headers, body) and how answers are READ,
// using the wire shapes of the Django backend at commit 0f3d0b7. No real network.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import {
  ApiConfigError, ApiError, ApiIdentityError, ApiResponseError, ApiUnavailableError, createApiClient,
} from '../../src/api';
import type { ApiClient, FetchLike } from '../../src/api';
import { API_MESSAGES } from '../../src/apiErrors';
import {
  fixedEvent, fixedEventWire, IDS, minimalNewActivity, plannedFlexibleWire,
} from '../fixtures/activities';
import { SEED_PHRASES } from '../fixtures/phrases';
import { plan, planWire } from '../fixtures/plans';
import {
  createFakeFetch, jsonResponse, textResponse,
} from '../mocks/fakeFetch';
import type { FakeReply } from '../mocks/fakeFetch';

const BASE = 'http://127.0.0.1:3001';
const DEVICE_ID = 'test-device-aaaa-0001';

/** Makes a client with a fake fetch that gives `replies`, and a fixed test device ID. */
function setup(replies: FakeReply[], options: { getDeviceId?: () => Promise<string>; timeoutMs?: number; baseUrl?: string } = {}) {
  const fake = createFakeFetch(...replies);
  const getDeviceId = jest.fn(options.getDeviceId ?? (async () => DEVICE_ID));
  const client = createApiClient({
    baseUrl: options.baseUrl ?? BASE, getDeviceId, fetch: fake.fetch, timeoutMs: options.timeoutMs,
  });
  return { client, calls: fake.calls, getDeviceId };
}

/** One call for every scoped endpoint, with the reply each expects. */
const SCOPED: [string, (c: ApiClient) => Promise<unknown>, FakeReply][] = [
  ['activities', (c) => c.activities(), jsonResponse(200, { items: [fixedEventWire] })],
  ['createActivity', (c) => c.createActivity(minimalNewActivity), jsonResponse(201, { item: fixedEventWire })],
  ['updateCompleted', (c) => c.updateCompleted(IDS.tutorial, true), jsonResponse(200, { item: fixedEventWire })],
  ['updateActivity', (c) => c.updateActivity(IDS.tutorial, { name: 'X' }), jsonResponse(200, { item: fixedEventWire })],
  ['deleteActivity', (c) => c.deleteActivity(IDS.tutorial), jsonResponse(200, { deleted: true })],
  ['plan', (c) => c.plan('2026-12-17'), jsonResponse(200, planWire)],
  ['adoptPlan', (c) => c.adoptPlan(plan), jsonResponse(200, { items: [plannedFlexibleWire] })],
];

describe('request contract: method, URL, headers and body', () => {
  it('T-API-01 activities(): GET /api/activities with Accept and X-Device-Id only', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [fixedEventWire] })]);
    await expect(client.activities()).resolves.toEqual({ items: [fixedEvent] });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${BASE}/api/activities`);
    expect(calls[0].init.method).toBe('GET');
    expect(calls[0].init.headers).toEqual({ Accept: 'application/json', 'X-Device-Id': DEVICE_ID });
    expect(calls[0].init.body).toBeUndefined();
  });

  it('T-API-02 activities(query): from, to and order in the query string; empty values left out', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [] }), jsonResponse(200, { items: [] })]);
    await client.activities({ from: '2026-12-16', to: '2026-12-22', order: 'priority' });
    await client.activities({ from: '', to: '2026-12-22' });
    expect(calls[0].url).toBe(`${BASE}/api/activities?from=2026-12-16&to=2026-12-22&order=priority`);
    expect(calls[1].url).toBe(`${BASE}/api/activities?to=2026-12-22`);
  });

  it('T-API-03 createActivity(): POST JSON body in camelCase, with Content-Type', async () => {
    const { client, calls } = setup([jsonResponse(201, { item: fixedEventWire })]);
    const input = { ...minimalNewActivity, importance: 4, urgency: null, durationMin: null };
    await expect(client.createActivity(input)).resolves.toEqual({ item: fixedEvent });
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].url).toBe(`${BASE}/api/activities`);
    expect(calls[0].init.headers['Content-Type']).toBe('application/json');
    expect(JSON.parse(calls[0].init.body ?? '')).toEqual({
      name: 'Tutorial preparation', date: '2026-12-17', startTime: '10:00', endTime: '11:00', demand: 'MEDIUM', importance: 4, urgency: null, durationMin: null,
    });
  });

  it('DEF-004 createActivity(): sends a fresh Idempotency-Key per save, so a resent create makes one task', async () => {
    const keys = ['key-aaaa-0001', 'key-bbbb-0002'];
    const fake = createFakeFetch(jsonResponse(201, { item: fixedEventWire }), jsonResponse(201, { item: fixedEventWire }), jsonResponse(200, { items: [] }));
    const client = createApiClient({
      baseUrl: BASE, getDeviceId: async () => DEVICE_ID, fetch: fake.fetch, newIdempotencyKey: () => keys.shift() ?? 'unused',
    });
    await client.createActivity(minimalNewActivity);
    await client.createActivity(minimalNewActivity);
    await client.activities();
    expect(fake.calls[0].init.headers['Idempotency-Key']).toBe('key-aaaa-0001');
    expect(fake.calls[1].init.headers['Idempotency-Key']).toBe('key-bbbb-0002');
    expect(fake.calls[2].init.headers['Idempotency-Key']).toBeUndefined();
  });

  it('DEF-004 createActivity(): a 200 replay of an earlier create is read like a 201', async () => {
    const fake = createFakeFetch(jsonResponse(200, { item: fixedEventWire }));
    const client = createApiClient({ baseUrl: BASE, getDeviceId: async () => DEVICE_ID, fetch: fake.fetch });
    await expect(client.createActivity(minimalNewActivity)).resolves.toEqual({ item: fixedEvent });
    expect(fake.calls[0].init.headers['Idempotency-Key']).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  });

  it('DEF-004 createActivity(): if no key can be made, the save still goes out without one', async () => {
    const fake = createFakeFetch(jsonResponse(201, { item: fixedEventWire }));
    const client = createApiClient({
      baseUrl: BASE, getDeviceId: async () => DEVICE_ID, fetch: fake.fetch, newIdempotencyKey: () => { throw new Error('no random'); },
    });
    await expect(client.createActivity(minimalNewActivity)).resolves.toEqual({ item: fixedEvent });
    expect(fake.calls[0].init.headers['Idempotency-Key']).toBeUndefined();
  });

  it.each([true, false])('T-API-04 updateCompleted(id, %s): PATCH sets completed explicitly (not a toggle)', async (completed) => {
    const { client, calls } = setup([jsonResponse(200, { item: { ...fixedEventWire, completed } })]);
    const result = await client.updateCompleted(IDS.tutorial, completed);
    expect(calls[0].init.method).toBe('PATCH');
    expect(calls[0].url).toBe(`${BASE}/api/activities/${IDS.tutorial}`);
    expect(JSON.parse(calls[0].init.body ?? '')).toEqual({ completed });
    expect(result.item.completed).toBe(completed);
  });

  it('T-API-05 updateActivity(): PATCH sends only the given fields, and null clears', async () => {
    const { client, calls } = setup([jsonResponse(200, { item: fixedEventWire })]);
    await client.updateActivity(IDS.tutorial, { name: 'Essay draft', durationMin: null });
    expect(JSON.parse(calls[0].init.body ?? '')).toEqual({ name: 'Essay draft', durationMin: null });
  });

  it('T-API-06 deleteActivity(): DELETE with the id encoded in the path', async () => {
    const { client, calls } = setup([jsonResponse(200, { deleted: true })]);
    await expect(client.deleteActivity('a/b?c')).resolves.toEqual({ deleted: true });
    expect(calls[0].init.method).toBe('DELETE');
    expect(calls[0].url).toBe(`${BASE}/api/activities/a%2Fb%3Fc`);
    expect(calls[0].init.body).toBeUndefined();
    expect(calls[0].init.headers['Content-Type']).toBeUndefined();
  });

  it('T-API-07 plan(): POST /api/plan with date and preferences; reads the UNWRAPPED plan', async () => {
    const { client, calls } = setup([jsonResponse(200, planWire), jsonResponse(200, planWire)]);
    await expect(client.plan('2026-12-17', { energyBudget: 20 })).resolves.toEqual(plan);
    await client.plan('2026-12-17');
    expect(calls[0].url).toBe(`${BASE}/api/plan`);
    expect(JSON.parse(calls[0].init.body ?? '')).toEqual({ date: '2026-12-17', preferences: { energyBudget: 20 } });
    expect(JSON.parse(calls[1].init.body ?? '')).toEqual({ date: '2026-12-17', preferences: {} });
  });

  it('T-API-08 adoptPlan(): sends date, preferences and ONLY id/start/end of each item', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [plannedFlexibleWire, fixedEventWire] })]);
    const result = await client.adoptPlan(plan);
    expect(calls[0].url).toBe(`${BASE}/api/plan/adopt`);
    expect(JSON.parse(calls[0].init.body ?? '')).toEqual({
      date: '2026-12-17',
      preferences: { energyBudget: 15 },
      items: [{ id: IDS.essay, start: '08:00', end: '08:55' }],
    });
    expect(result.items.map((a) => a.id)).toEqual([IDS.essay, IDS.tutorial]);
  });

  it('T-API-09 phrases(): public, so NO X-Device-Id, and the identity is never asked for', async () => {
    const { client, calls, getDeviceId } = setup([jsonResponse(200, { items: SEED_PHRASES })]);
    await expect(client.phrases()).resolves.toEqual({ items: SEED_PHRASES });
    expect(calls[0].url).toBe(`${BASE}/api/phrases`);
    expect(calls[0].init.headers).toEqual({ Accept: 'application/json' });
    expect(getDeviceId).not.toHaveBeenCalled();
  });

  it('T-API-10 base URL is normalised once (trailing slash) and paths are appended', async () => {
    const { client, calls } = setup([jsonResponse(200, { items: [] })], { baseUrl: `${BASE}/` });
    await client.phrases();
    expect(calls[0].url).toBe(`${BASE}/api/phrases`);
  });

  it('T-API-11 an invalid base URL fails when the client is made', () => {
    expect(() => createApiClient({ baseUrl: `${BASE}/api`, getDeviceId: async () => DEVICE_ID })).toThrow(ApiConfigError);
  });
});

describe('device scoping (X-Device-Id)', () => {
  it.each(SCOPED)('T-API-20 %s sends the same X-Device-Id', async (_name, call, reply) => {
    const { client, calls } = setup([reply]);
    await call(client);
    expect(calls[0].init.headers['X-Device-Id']).toBe(DEVICE_ID);
  });

  it('T-API-21 the ID is stable across many requests', async () => {
    const { client, calls } = setup(SCOPED.map(([, , reply]) => reply));
    for (const [, call] of SCOPED) {
      await call(client); // one request at a time, on purpose
    }
    expect(new Set(calls.map((c) => c.init.headers['X-Device-Id']))).toEqual(new Set([DEVICE_ID]));
  });

  it.each(SCOPED)('T-API-22 %s: identity failure sends NOTHING (no unscoped request)', async (_name, call) => {
    const { client, calls } = setup([], { getDeviceId: async () => { throw new Error('storage broken'); } });
    const result = call(client);
    await expect(result).rejects.toBeInstanceOf(ApiIdentityError);
    await expect(result).rejects.toMatchObject({ kind: 'identity-unavailable' });
    expect(calls).toHaveLength(0);
  });

  it.each([
    ['7 characters (just below minimum)', 'abcdefg'],
    ['65 characters (just above maximum)', 'a'.repeat(65)],
    ['empty', ''],
    ['a space', 'abcd efgh'],
    ['an underscore', 'abcd_efgh'],
    ['non-ASCII letters', 'äbcdefgh'],
  ])('T-API-23 an ID with %s is refused and nothing is sent', async (_name, badId) => {
    const { client, calls } = setup([], { getDeviceId: async () => badId });
    await expect(client.activities()).rejects.toBeInstanceOf(ApiIdentityError);
    expect(calls).toHaveLength(0);
  });

  it.each([
    ['8 characters (minimum)', 'abcd-123'],
    ['64 characters (maximum)', 'A1-'.repeat(21).concat('b')],
  ])('T-API-24 an ID with %s is accepted', async (_name, goodId) => {
    const { client, calls } = setup([jsonResponse(200, { items: [] })], { getDeviceId: async () => goodId });
    await client.activities();
    expect(calls[0].init.headers['X-Device-Id']).toBe(goodId);
  });

  it('T-API-25 a public request still works when the identity is broken', async () => {
    const { client } = setup([jsonResponse(200, { items: [] })], { getDeviceId: async () => { throw new Error('x'); } });
    await expect(client.phrases()).resolves.toEqual({ items: [] });
  });
});

describe('error classification', () => {
  it('T-API-30 400 keeps the API\'s plain message and stays an ApiError (legacy contract)', async () => {
    const { client } = setup([jsonResponse(400, { error: 'Name must be 1–120 characters' })]);
    const result = client.createActivity(minimalNewActivity);
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ kind: 'validation', status: 400, message: 'Name must be 1–120 characters' });
  });

  it('T-API-31 404 is not-found', async () => {
    const { client } = setup([jsonResponse(404, { error: 'Task not found' })]);
    await expect(client.deleteActivity(IDS.tutorial)).rejects.toMatchObject({ kind: 'not-found', status: 404 });
  });

  it('T-API-32 409 on adopt is a conflict with the API\'s message', async () => {
    const message = 'Your tasks changed since this plan was made. Please make a new plan.';
    const { client } = setup([jsonResponse(409, { error: message })]);
    await expect(client.adoptPlan(plan)).rejects.toMatchObject({ kind: 'conflict', status: 409, message });
  });

  it('T-API-33 413 is payload-too-large', async () => {
    const { client } = setup([jsonResponse(413, { error: 'Payload too large' })]);
    await expect(client.createActivity(minimalNewActivity)).rejects.toMatchObject({ kind: 'payload-too-large' });
  });

  it('T-API-34 429 reads Retry-After', async () => {
    const { client } = setup([jsonResponse(429, { error: 'Too many requests. Please wait a minute and try again.' }, { 'Retry-After': '42' })]);
    await expect(client.activities()).rejects.toMatchObject({ kind: 'rate-limited', status: 429, retryAfterSeconds: 42 });
  });

  it('T-API-35 429 with no readable Retry-After (web CORS) uses the bounded fallback', async () => {
    const { client } = setup([jsonResponse(429, { error: 'Too many requests. Please wait a minute and try again.' })]);
    await expect(client.activities()).rejects.toMatchObject({ retryAfterSeconds: 60 });
  });

  it('T-API-36 500 JSON is ApiUnavailableError kind server (legacy contract)', async () => {
    const { client } = setup([jsonResponse(500, { error: 'Unexpected server error' })]);
    const result = client.activities();
    await expect(result).rejects.toBeInstanceOf(ApiUnavailableError);
    await expect(result).rejects.toMatchObject({ kind: 'server', status: 500 });
  });

  it.each([502, 503, 504])('T-API-37 proxy %i with an HTML body is kind server, not a JSON crash', async (status) => {
    const { client } = setup([textResponse(status, '<html>Bad gateway</html>')]);
    await expect(client.phrases()).rejects.toMatchObject({ kind: 'server', status });
  });

  it('T-API-38 4xx with a non-JSON body still gives an ApiError with a generic message', async () => {
    const { client } = setup([textResponse(404, 'Not Found')]);
    await expect(client.phrases()).rejects.toMatchObject({ kind: 'not-found', message: 'Request failed: 404' });
  });

  it('T-API-39 fetch failing (offline) is kind network', async () => {
    const { client } = setup([new TypeError('Network request failed')]);
    const result = client.phrases();
    await expect(result).rejects.toBeInstanceOf(ApiUnavailableError);
    await expect(result).rejects.toMatchObject({ kind: 'network', message: API_MESSAGES.network });
  });

  it('T-API-40 no answer before the timeout is kind timeout, not network', async () => {
    const { client } = setup(['hang'], { timeoutMs: 20 });
    await expect(client.phrases()).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('T-API-41 the body failing to arrive is kind network', async () => {
    const broken = { ...jsonResponse(200, {}), text: async () => { throw new TypeError('stream broke'); } };
    const { client } = setup([broken]);
    await expect(client.phrases()).rejects.toMatchObject({ kind: 'network' });
  });

  it.each([
    ['HTML', textResponse(200, '<html>login page</html>')],
    ['an empty body', textResponse(200, '')],
    ['the wrong JSON shape', jsonResponse(200, { phrases: [] })],
    ['a phrase with a missing field', jsonResponse(200, { items: [{ id: 'help' }] })],
  ])('T-API-42 a 2xx answer with %s is ApiResponseError, kept apart from connection loss', async (_name, reply) => {
    const { client } = setup([reply]);
    const result = client.phrases();
    await expect(result).rejects.toBeInstanceOf(ApiResponseError);
    await expect(result).rejects.toMatchObject({ kind: 'malformed-response' });
  });

  it('T-API-43 { deleted: false } is not accepted as a successful delete', async () => {
    const { client } = setup([jsonResponse(200, { deleted: false })]);
    await expect(client.deleteActivity(IDS.tutorial)).rejects.toBeInstanceOf(ApiResponseError);
  });

  it('T-API-44 a failed change is NOT retried automatically', async () => {
    const { client, calls } = setup([jsonResponse(500, { error: 'x' }), jsonResponse(201, { item: fixedEventWire })]);
    await expect(client.createActivity(minimalNewActivity)).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(calls).toHaveLength(1);
  });

  it('T-API-45 the default timeout is 8 seconds (preserved from the old api.ts)', async () => {
    jest.useFakeTimers();
    try {
      let aborted = false;
      const fetch: FetchLike = (_url, init) => new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => { aborted = true; reject(new Error('Aborted')); });
      });
      const client = createApiClient({ baseUrl: BASE, getDeviceId: async () => DEVICE_ID, fetch });
      const result = client.phrases();
      jest.advanceTimersByTime(7999);
      expect(aborted).toBe(false);
      jest.advanceTimersByTime(1);
      await expect(result).rejects.toMatchObject({ kind: 'timeout' });
    } finally {
      jest.useRealTimers();
    }
  });
});
