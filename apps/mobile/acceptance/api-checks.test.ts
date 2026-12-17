// API half of REAL_USER_E2E.md checks, against a private Django with a frozen clock.
// Each test name starts with the spec ID. A pass here is NOT a pass of the whole check:
// the phone half (screen, reader, text size, real offline) is recorded separately.
// Each test uses new device IDs, so its data never mixes with another test's.
import { afterEach, beforeAll, describe, expect, it } from '@jest/globals';

import { todaySections } from '../src/activityOrder';
import { ApiError, ApiIdentityError } from '../src/apiErrors';
import { buildNewTask } from '../src/newTask';
import type { Activity, Plan } from '../src/types';
import {
  FROZEN, newPhone, raw, readback, requirePrivateApi, seed, setClock,
} from './harness';
import { DAY, SEEDS } from './seeds';

const D27 = '2027-01-27';

beforeAll(async () => {
  await requirePrivateApi();
  setClock(FROZEN);
});

afterEach(() => setClock(FROZEN));

const byName = (plan: Plan, name: string) => plan.items.filter((i) => i.name === name);
const plannedFields = (a: Activity) => ({ plannedStart: a.plannedStart, plannedEnd: a.plannedEnd });

describe('Account (API half)', () => {
  it('AC01 a new phone gets an honest empty list and the public phrases; no auth request is made', async () => {
    const a = newPhone('ac01');
    expect(await readback(a, D27)).toEqual([]);
    expect((await a.api.phrases()).items).toHaveLength(9);
    expect(a.seen.map((r) => new URL(r.url).pathname)).toEqual(['/api/activities', '/api/phrases']);
  });

  it('AC05 each phone sees only its own tasks and plan; foreign PATCH and DELETE are 404; nothing changes', async () => {
    const a = newPhone('ac05a');
    const b = newPhone('ac05b');
    const { X } = await seed(a, { X: SEEDS.X });
    const { Y } = await seed(b, { Y: SEEDS.Y });

    expect((await readback(a, D27)).map((t) => t.id)).toEqual([X.id]);
    expect((await readback(b, D27)).map((t) => t.id)).toEqual([Y.id]);

    const planA = await a.api.plan(D27, { energyBudget: 15 });
    const planB = await b.api.plan(D27, { energyBudget: 15 });
    expect(planA.items.map((i) => i.id)).toEqual([X.id]);
    expect(planB.items.map((i) => i.id)).toEqual([Y.id]);
    const adoptedA = await a.api.adoptPlan(planA);
    const adoptedB = await b.api.adoptPlan(planB);
    expect(adoptedA.items.map((t) => t.id)).toEqual([X.id]);
    expect(adoptedB.items.map((t) => t.id)).toEqual([Y.id]);
    const xAfterAdopt = (await readback(a, D27))[0];

    const patch = await raw('PATCH', `/api/activities/${X.id}`, { 'X-Device-Id': b.deviceId }, { name: 'hijack' });
    const del = await raw('DELETE', `/api/activities/${X.id}`, { 'X-Device-Id': b.deviceId });
    expect(patch.status).toBe(404);
    expect(del.status).toBe(404);

    expect(await readback(a, D27)).toEqual([xAfterAdopt]);
    expect((await readback(b, D27)).map((t) => t.id)).toEqual([Y.id]);
    expect(a.deviceId).not.toBe(b.deviceId);
  });

  it('AC06 headerless task requests are 400; phrases need no ID; with no valid ID the app sends nothing', async () => {
    const get = await raw('GET', `/api/activities?from=${D27}&to=${D27}`);
    const post = await raw('POST', '/api/activities', {}, SEEDS.F);
    expect(get.status).toBe(400);
    expect(post.status).toBe(400);
    expect(get.body).toEqual({ error: expect.any(String) });

    const phrases = await raw('GET', '/api/phrases');
    expect(phrases.status).toBe(200);

    const broken = newPhone('ac06', async () => { throw new Error('storage unavailable'); });
    await expect(broken.api.activities({ from: D27, to: D27 })).rejects.toBeInstanceOf(ApiIdentityError);
    await expect(broken.api.createActivity(SEEDS.F)).rejects.toBeInstanceOf(ApiIdentityError);
    expect(broken.seen).toHaveLength(0);
    expect((await broken.api.phrases()).items).toHaveLength(9);
    expect(broken.seen[0].headers['X-Device-Id']).toBeUndefined();
  });
});

describe('Talk (API half)', () => {
  it('TK01 public GET /phrases gives nine cards; I need help shows "I need assistance."', async () => {
    const c = newPhone('tk01');
    const { items } = await c.api.phrases();
    expect(items).toHaveLength(9);
    const help = items.find((p) => p.label === 'I need help');
    expect(help?.text).toBe('I need assistance.');
    expect(c.seen[0].headers['X-Device-Id']).toBeUndefined();
  });
});

describe('Daily planning (API half)', () => {
  it('DP01 Today, Tomorrow and 7-day ranges; scores 225, 96, null; X, Y, Z in Do next and F in Schedule', async () => {
    const b = newPhone('dp01');
    const s = await seed(b, { ...DAY, L: SEEDS.L });

    const today = await readback(b, D27);
    expect(today.map((t) => t.id).sort()).toEqual([s.F.id, s.X.id, s.Y.id, s.Z.id].sort());
    expect(await readback(b, '2027-01-28')).toEqual([]);
    const week = await readback(b, D27, '2027-02-02');
    expect(week.map((t) => t.id)).toContain(s.L.id);
    expect(week).toHaveLength(5);

    const score = (id: string) => today.find((t) => t.id === id)?.priorityScore;
    expect([score(s.X.id), score(s.Y.id), score(s.Z.id)]).toEqual([225, 96, null]);

    const sections = todaySections(today);
    expect(sections.doNext.map((t) => t.name)).toEqual(['Debug CG3207', 'Team demo', 'PRIVATE-73 review']);
    expect(sections.schedule.map((t) => t.name)).toEqual(['CS2113 T5 COM1-0210']);
  });

  it('DP02 quick-add defaults save one task (08:00–22:00, 30 min, MEDIUM, score 150); done is a set on the same ID', async () => {
    const a = newPhone('dp02');
    const tooLong = await raw('POST', '/api/activities', { 'X-Device-Id': a.deviceId }, buildNewTask({ name: 'x'.repeat(121), when: 'today', importance: 'should' }, D27));
    expect(tooLong.status).toBe(400);

    const { item } = await a.api.createActivity(buildNewTask({ name: 'Read chapter 3', when: 'today', importance: 'should' }, D27));
    expect(item).toMatchObject({
      name: 'Read chapter 3', date: D27, startTime: '08:00', endTime: '22:00', durationMin: 30, demand: 'MEDIUM', priorityScore: 150, completed: false,
    });
    expect((await a.api.updateCompleted(item.id, true)).item).toMatchObject({ id: item.id, completed: true });
    expect((await a.api.updateCompleted(item.id, false)).item).toMatchObject({ id: item.id, completed: false });
    const after = await readback(a, D27);
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ id: item.id, completed: false });
  });

  it('DP09 one DELETE X gives { deleted: true }; X is gone, Y untouched; a second DELETE is 404', async () => {
    const a = newPhone('dp09');
    const s = await seed(a, { X: SEEDS.X, Y: SEEDS.Y });
    expect(await a.api.deleteActivity(s.X.id)).toEqual({ deleted: true });
    expect(await readback(a, D27)).toEqual([s.Y]);
    await expect(a.api.deleteActivity(s.X.id)).rejects.toMatchObject({ status: 404 });
  });

  it('DP10 Tomorrow + Must do "Review slides" saves one task on 28 Jan with score 128', async () => {
    const b = newPhone('dp10');
    const { item } = await b.api.createActivity(buildNewTask({ name: 'Review slides', when: 'tomorrow', importance: 'must' }, D27));
    expect(item).toMatchObject({ date: '2027-01-28', priorityScore: 128 });
    expect(await readback(b, '2027-01-28')).toHaveLength(1);
  });

  it('DP13 preview at 07:30: Effort 12/15; X 09:00–09:25, Y 11:30–11:55, Z 14:00–14:55; four rounds; nothing saved', async () => {
    const b = newPhone('dp13');
    const s = await seed(b, DAY);
    const before = await readback(b, D27);
    const plan = await b.api.plan(D27, { energyBudget: 15 });

    expect(plan).toMatchObject({ energy: 12, energyBudget: 15, overBudget: false, sensoryClose: false, missed: [] });
    expect(plan.items.map(({ name, start, end }) => ({ name, start, end }))).toEqual([
      { name: 'Debug CG3207', start: '09:00', end: '09:25' },
      { name: 'Team demo', start: '11:30', end: '11:55' },
      { name: 'PRIVATE-73 review', start: '14:00', end: '14:55' },
    ]);
    expect(plan.items.every((i) => i.reason.length > 0)).toBe(true);
    expect(plan.items.map((i) => i.id)).not.toContain(s.F.id);
    expect(plan.rounds).toHaveLength(4);
    const zRounds = plan.rounds.filter((r) => r.id === s.Z.id);
    expect(zRounds.map((r) => [r.start, r.minutes])).toEqual([['14:00', 25], ['14:30', 25]]);
    expect(await readback(b, D27)).toEqual(before);
  });

  it('DP14 Day + H is 16/15 over budget; H moved to tomorrow gives 12/15; H at Effort 3 gives 15/15', async () => {
    const b = newPhone('dp14');
    const s = await seed(b, { ...DAY, H: SEEDS.H });
    expect(await b.api.plan(D27, { energyBudget: 15 })).toMatchObject({ energy: 16, overBudget: true });
    await b.api.updateActivity(s.H.id, { date: '2027-01-28' });
    expect(await b.api.plan(D27, { energyBudget: 15 })).toMatchObject({ energy: 12, overBudget: false });
    expect(await readback(b, D27, '2027-01-28')).toHaveLength(5);

    const control = newPhone('dp14c');
    await seed(control, { ...DAY, H: { ...SEEDS.H, energy: 3 } });
    expect(await control.api.plan(D27, { energyBudget: 15 })).toMatchObject({ energy: 15, overBudget: false });
  });

  it.each([
    ['11:29', 5, true],
    ['11:30', 5, false],
    ['11:31', 5, false],
    ['11:29', 3, false],
    ['11:29', 4, true],
  ])('DP15 fixed Y at %s with Busy-ness %d: sensoryClose %s; fixed events never move', async (start, sensory, expected) => {
    const b = newPhone('dp15');
    const { durationMin: _omit, ...fixedY } = SEEDS.Y;
    const s = await seed(b, {
      F: SEEDS.F, X: SEEDS.X, Y: { ...fixedY, startTime: start, endTime: '12:00', sensory },
    });
    const plan = await b.api.plan(D27, { energyBudget: 15 });
    expect(plan.sensoryClose).toBe(expected);
    expect(plan.items.map((i) => i.id)).toEqual([s.X.id]);
  });

  it('DP17 Z in 14:00–14:50 is missed with a reason; widened to 14:55 it fits exactly once', async () => {
    const b = newPhone('dp17');
    const s = await seed(b, { ...DAY, Z: { ...SEEDS.Z, endTime: '14:50' } });
    const first = await b.api.plan(D27, { energyBudget: 15 });
    expect(first.missed.map((m) => m.id)).toEqual([s.Z.id]);
    expect(first.missed[0].reason.length).toBeGreaterThan(0);
    expect(first.items.map((i) => i.id)).not.toContain(s.Z.id);

    await b.api.updateActivity(s.Z.id, { endTime: '14:55' });
    const second = await b.api.plan(D27, { energyBudget: 15 });
    expect(second.missed).toEqual([]);
    expect(second.items.filter((i) => i.id === s.Z.id)).toEqual([expect.objectContaining({ start: '14:00', end: '14:55' })]);
    const slots = [...second.items].sort((p, q) => p.start.localeCompare(q.start));
    slots.slice(1).forEach((slot, i) => expect(slot.start >= slots[i].end).toBe(true));
  });

  it('DP18 adopt twice at once: one consistent result; only flexible rows get planned times; PATCH clears Z', async () => {
    const b = newPhone('dp18');
    const s = await seed(b, DAY);
    const plan = await b.api.plan(D27, { energyBudget: 15 });
    const results = await Promise.allSettled([b.api.adoptPlan(plan), b.api.adoptPlan(plan)]);
    expect(results.some((r) => r.status === 'fulfilled')).toBe(true);
    const fulfilled = results.find((r) => r.status === 'fulfilled');
    expect(fulfilled?.status === 'fulfilled' && fulfilled.value.items).toHaveLength(4);

    const day = await readback(b, D27);
    expect(day).toHaveLength(4);
    for (const item of plan.items) {
      const row = day.find((t) => t.id === item.id);
      expect(row && plannedFields(row)).toEqual({ plannedStart: item.start, plannedEnd: item.end });
    }
    const f = day.find((t) => t.id === s.F.id);
    expect(f && plannedFields(f)).toEqual({ plannedStart: undefined, plannedEnd: undefined });
    for (const key of ['F', 'X', 'Y', 'Z'] as const) {
      expect(day.find((t) => t.id === s[key].id)).toMatchObject({ startTime: SEEDS[key].startTime, endTime: SEEDS[key].endTime });
    }

    await b.api.updateActivity(s.Z.id, { durationMin: 25 });
    const z = (await readback(b, D27)).find((t) => t.id === s.Z.id);
    expect(z && plannedFields(z)).toEqual({ plannedStart: undefined, plannedEnd: undefined });
  });

  it('DP19 a stale preview (X changed elsewhere) is refused with 409 and changes nothing; a fresh plan reflects it', async () => {
    const b = newPhone('dp19a');
    const s = await seed(b, DAY);
    const stale = await b.api.plan(D27, { energyBudget: 15 });
    await b.api.updateActivity(s.X.id, { durationMin: 30 });
    const error = await b.api.adoptPlan(stale).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, kind: 'conflict' });
    expect((error as ApiError).message.length).toBeGreaterThan(0);
    expect((await readback(b, D27)).every((t) => t.plannedStart === undefined)).toBe(true);
    // Fresh preview reflects the change: X now holds 30 minutes of focus (25 + 5, with a break).
    const fresh = await b.api.plan(D27, { energyBudget: 15 });
    expect(byName(fresh, 'Debug CG3207')[0].end).not.toBe(byName(stale, 'Debug CG3207')[0].end);
    const xMinutes = fresh.rounds.filter((r) => r.id === s.X.id).reduce((sum, r) => sum + r.minutes, 0);
    expect(xMinutes).toBe(30);
  });

  it('DP19 a preview whose first start has passed is refused with 409; a fresh plan starts after the server time', async () => {
    const b = newPhone('dp19b');
    await seed(b, DAY);
    const stale = await b.api.plan(D27, { energyBudget: 15 });
    setClock('2027-01-27T09:01:00+08:00');
    await expect(b.api.adoptPlan(stale)).rejects.toMatchObject({ status: 409 });
    expect((await readback(b, D27)).every((t) => t.plannedStart === undefined)).toBe(true);
    const fresh = await b.api.plan(D27, { energyBudget: 15 });
    expect(fresh.items.every((i) => i.start > '09:01')).toBe(true);
  });

  it('DP21 campus date rolls at SGT midnight; a past date is 400; at 09:07 nothing starts before 09:07', async () => {
    const all = newPhone('dp21');
    setClock('2027-01-26T15:59:00Z');
    expect((await all.api.plan('2027-01-26', {})).date).toBe('2027-01-26');
    setClock('2027-01-26T16:00:00Z');
    await expect(all.api.plan('2027-01-26', {})).rejects.toMatchObject({ status: 400 });

    setClock('2027-01-27T09:07:00+08:00');
    await seed(all, DAY);
    const plan = await all.api.plan(D27, { energyBudget: 15 });
    expect(plan.items.length).toBeGreaterThan(0);
    expect(plan.items.every((i) => i.start >= '09:07')).toBe(true);
  });

  it('DP22 empty and fixed-only days: nothing to plan, no writes', async () => {
    const c = newPhone('dp22');
    expect(await c.api.plan(D27, {})).toMatchObject({ items: [], missed: [] });
    const { F } = await seed(c, { F: SEEDS.F });
    expect(await c.api.plan(D27, {})).toMatchObject({ items: [], missed: [] });
    expect(await readback(c, D27)).toEqual([F]);
  });
});
