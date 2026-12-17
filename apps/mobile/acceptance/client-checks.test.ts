// CLIENT half of REAL_USER_E2E.md checks, against the same private Django as api-checks.test.ts.
// These go one layer above the API half: they drive the app's own services
// (createAppServices → remote*Service → api.ts) over real HTTP, and use the app's own logic
// (todaySections, nextActivity) on the server's real answers.
//
// What is real and what is injected:
// - Every request that reaches the server is real. Readbacks are independent GETs.
// - Faults (offline, timeout, 429, 500, malformed 200, a response lost after the server
//   committed) are injected in the transport, between api.ts and Node's fetch. Each test names
//   which. The server never sees an injected 429/500/malformed answer.
// - Nothing here proves a SCREEN behaviour (what the student sees, reader order, keyboard,
//   text size). Those stay unproven until a device run; see docs/RELEASE_CRITERIA.md.
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { todaySections } from '../src/activityOrder';
import { ApiError, ApiResponseError, ApiUnavailableError } from '../src/apiErrors';
import { createAppServices } from '../src/services/appServices';
import { nextActivity } from '../src/upNext';
import {
  FROZEN, newPhone, raw, readback, requirePrivateApi, seed, setClock, type Fault,
} from './harness';
import { DAY, SEEDS } from './seeds';

// Speech is the phone's own voice (device only, nothing over HTTP) and react-native can't load
// in plain Node. It is NOT tested here; every other service is the real one. (babel-jest hoists
// this above the imports.)
jest.mock('../src/services/expoSpeechService', () => ({ createExpoSpeechService: () => ({}) }));

const D27 = '2027-01-27';

beforeAll(async () => {
  await requirePrivateApi();
  setClock(FROZEN);
});

afterEach(() => setClock(FROZEN));

/** A phone whose transport injects `faults` in order, one per request, then passes through. */
function faultyPhone(label: string, faults: Fault[], timeoutMs?: number) {
  const phone = newPhone(label, undefined, { faults, timeoutMs });
  return { ...phone, services: createAppServices(phone.api) };
}

describe('Harness safety', () => {
  it('refuses a server that does not read our clock file (e.g. another process on the same port)', async () => {
    const real = process.env.QA_CLOCK_FILE;
    process.env.QA_CLOCK_FILE = `${real}.not-the-servers`;
    setClock(FROZEN); // a valid clock file, just not the one the server reads
    try {
      await expect(requirePrivateApi()).rejects.toThrow(/clock/i);
    } finally {
      process.env.QA_CLOCK_FILE = real;
    }
  });
});

describe('Account (client half)', () => {
  it('AC01 offline first load is an error, never a false empty list; after reconnecting the guest gets an honest empty list and nine phrases; no auth request', async () => {
    const a = faultyPhone('ac01c', ['offline', 'offline']);
    await expect(a.services.activities.list({ from: D27, to: D27 })).rejects.toBeInstanceOf(ApiUnavailableError);
    await expect(a.services.phrases.list()).rejects.toBeInstanceOf(ApiUnavailableError);
    // Reconnected: the same services, real answers.
    expect(await a.services.activities.list({ from: D27, to: D27 })).toEqual([]);
    expect(await a.services.phrases.list()).toHaveLength(9);
    expect(a.seen.every((r) => !r.url.includes('/auth'))).toBe(true);
  });
});

describe('Talk (client half)', () => {
  it('TK09 offline and malformed 200 phrase loads are errors; a retry gets the nine real cards', async () => {
    const c = faultyPhone('tk09c', ['offline', 'malformed-200']);
    await expect(c.services.phrases.list()).rejects.toBeInstanceOf(ApiUnavailableError);
    await expect(c.services.phrases.list()).rejects.toBeInstanceOf(ApiResponseError);
    const cards = await c.services.phrases.list();
    expect(cards).toHaveLength(9);
    expect(cards.some((p) => p.text === 'I need assistance.')).toBe(true);
  });
});

describe('Daily planning (client half)', () => {
  it('DP10 a 429 on save is an error with a wait; nothing is saved; one retry saves exactly one task', async () => {
    const b = faultyPhone('dp10c', ['status-429']);
    const input = { ...SEEDS.X, name: 'Review slides', date: '2027-01-28' };
    const first = b.services.activities.create(input);
    await expect(first).rejects.toBeInstanceOf(ApiError);
    await expect(first).rejects.toMatchObject({ kind: 'rate-limited' });
    expect(await readback(b, '2027-01-28')).toEqual([]);
    const saved = await b.services.activities.create(input);
    expect(await readback(b, '2027-01-28')).toEqual([saved]);
  });

  it('DP11 the server commits but the answer is lost: the app reports a network error, the list has exactly one task, and resending its Idempotency-Key gives back the same task', async () => {
    const b = faultyPhone('dp11c', ['lost-after-commit']);
    await expect(b.services.activities.create(SEEDS.X)).rejects.toMatchObject({ kind: 'network' });
    const after = await readback(b, D27);
    expect(after).toHaveLength(1);
    const post = b.seen.find((r) => r.method === 'POST');
    const key = post?.headers['Idempotency-Key'];
    expect(key).toMatch(/^[A-Za-z0-9-]{8,64}$/);
    // The resend the app could make. LOCAL server only: the public server ignores this header.
    const resent = await raw('POST', '/api/activities', { 'X-Device-Id': b.deviceId, 'Idempotency-Key': key as string }, SEEDS.X);
    expect((resent.body as { item: { id: string } }).item.id).toBe(after[0].id);
    expect(await readback(b, D27)).toHaveLength(1);
  });

  it('DP12 task list and preview: offline, timeout, 500 and malformed 200 each reject (never a false empty); then real data loads', async () => {
    const b = faultyPhone('dp12c', ['offline', 'delay', 'status-500', 'malformed-200', 'offline', 'delay', 'status-500', 'malformed-200'], 300);
    // Seed through a clean phone with the same ID, so the faults only hit the reads.
    const clean = newPhone('dp12s', async () => b.deviceId);
    await seed(clean, DAY);
    const kinds: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      kinds.push(await b.services.activities.list({ from: D27, to: D27 }).then(() => 'resolved', (e: { kind: string }) => e.kind));
    }
    for (let i = 0; i < 4; i += 1) {
      kinds.push(await b.services.planning.generate({ date: D27 }).then(() => 'resolved', (e: { kind: string }) => e.kind));
    }
    expect(kinds).toEqual(['network', 'timeout', 'server', 'malformed-response', 'network', 'timeout', 'server', 'malformed-response']);
    expect(await b.services.activities.list({ from: D27, to: D27 })).toHaveLength(4);
    expect((await b.services.planning.generate({ date: D27 })).items.length).toBeGreaterThan(0);
  });

  it('DP13 through the app: Today sections and Home "Up next" from real data, before and after Use this plan', async () => {
    const b = faultyPhone('dp13c', []);
    await seed(b, DAY);
    const before = await b.services.activities.list({ from: D27, to: D27 });
    const sections = todaySections(before);
    expect(sections.doNext.map((t) => t.name)).toEqual(['Debug CG3207', 'Team demo', 'PRIVATE-73 review']);
    // Before adopting, only the fixed F has real times.
    expect(nextActivity(before, '07:30')?.task.name).toBe('CS2113 T5 COM1-0210');
    const plan = await b.services.planning.generate({ date: D27, preferences: { energyBudget: 15 } });
    const adopted = await b.services.planning.adopt({ date: D27, preferences: { energyBudget: 15 }, items: plan.items });
    expect(adopted.persisted).toBe(true);
    const after = await b.services.activities.list({ from: D27, to: D27 });
    expect(nextActivity(after, '07:30')).toMatchObject({ task: { name: 'Debug CG3207' }, start: '09:00', end: '09:25' });
  });

  it('DP20 the adopt answer is lost after the server saved: the app shows no success, and a refresh shows exactly the previewed times', async () => {
    const b = faultyPhone('dp20c', [null, null, null, null, null, 'lost-after-commit']);
    await seed(b, DAY);
    const plan = await b.services.planning.generate({ date: D27, preferences: { energyBudget: 15 } });
    await expect(b.services.planning.adopt({ date: D27, preferences: { energyBudget: 15 }, items: plan.items }))
      .rejects.toMatchObject({ kind: 'network' });
    const saved = await b.services.activities.list({ from: D27, to: D27 });
    for (const item of plan.items) {
      expect(saved.find((t) => t.id === item.id)).toMatchObject({ plannedStart: item.start, plannedEnd: item.end });
    }
  });
});
