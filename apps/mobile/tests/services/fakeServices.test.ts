// M0-FR08: the test doubles keep the service contracts and never share state between instances.
import { describe, expect, it } from '@jest/globals';
import { ApiError } from '../../src/apiErrors';
import { IDS, minimalNewActivity, plannedFlexible } from '../fixtures/activities';
import { SEED_PHRASES } from '../fixtures/phrases';
import { plan } from '../fixtures/plans';
import {
  createFakeActivityService, createFakeChatService, createFakeNotificationService, createFakePhraseService,
  createFakePlanningService, createFakeServices, createFakeSpeechService,
} from '../mocks/fakeServices';

describe('isolation', () => {
  it('T-FAKE-01 two service sets share no state', async () => {
    const a = createFakeServices();
    const b = createFakeServices();
    await a.activities.create(minimalNewActivity);
    a.chat.send('me', 'Hello');
    a.notifications.show({ tone: 'info', message: 'Hi', persistent: false });
    expect(await b.activities.list()).toEqual([]);
    expect(b.chat.list()).toEqual([]);
    expect(b.notifications.list()).toEqual([]);
  });

  it('T-FAKE-02 returned tasks are copies: changing them doesn\'t change the store', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    const [first] = await service.list();
    first.name = 'changed';
    expect((await service.list())[0].name).toBe(plannedFlexible.name);
  });
});

describe('FakeActivityService keeps the documented API behaviour', () => {
  it('T-FAKE-10 create: trims the name, completed=false, priorityScore null when a rating is missing, no planned times', async () => {
    const service = createFakeActivityService();
    const created = await service.create({ ...minimalNewActivity, name: '  Essay  ', importance: 4, urgency: 5 });
    expect(created).toMatchObject({ name: 'Essay', completed: false, priorityScore: null });
    expect(created).not.toHaveProperty('plannedStart');
    expect(created).not.toHaveProperty('durationMin');
  });

  it('T-FAKE-11 create: priorityScore = urgency² × (importance + commitment)', async () => {
    const created = await createFakeActivityService().create({
      ...minimalNewActivity, importance: 4, urgency: 5, commitment: 3,
    });
    expect(created.priorityScore).toBe(175);
  });

  it('T-FAKE-12 setCompleted keeps planned times; it is a set, not a toggle', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    await service.setCompleted(IDS.essay, true);
    const again = await service.setCompleted(IDS.essay, true);
    expect(again.completed).toBe(true);
    expect(again.plannedStart).toBe('08:00');
  });

  it('T-FAKE-13 update of a schedule field clears planned times; null clears durationMin', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    const updated = await service.update(IDS.essay, { durationMin: null });
    expect(updated).not.toHaveProperty('plannedStart');
    expect(updated).not.toHaveProperty('durationMin');
  });

  it('T-FAKE-14 update of a name keeps planned times', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    expect((await service.update(IDS.essay, { name: 'New' })).plannedStart).toBe('08:00');
  });

  it('T-FAKE-15 unknown id and a second delete give a 404 ApiError, like the API', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    await service.remove(IDS.essay);
    await expect(service.remove(IDS.essay)).rejects.toMatchObject({ kind: 'not-found', status: 404 });
    await expect(service.setCompleted('missing', true)).rejects.toBeInstanceOf(ApiError);
  });

  it('T-FAKE-16 an empty update is a validation error', async () => {
    const service = createFakeActivityService([plannedFlexible]);
    await expect(service.update(IDS.essay, {})).rejects.toMatchObject({ kind: 'validation' });
  });

  it('T-FAKE-17 list filters by inclusive from/to and sorts chronologically', async () => {
    const service = createFakeActivityService();
    await service.create({ ...minimalNewActivity, name: 'Later', date: '2026-12-18', startTime: '08:00' });
    await service.create({ ...minimalNewActivity, name: 'Earlier', date: '2026-12-17', startTime: '09:00' });
    await service.create({ ...minimalNewActivity, name: 'Outside', date: '2026-12-20' });
    const names = (await service.list({ from: '2026-12-17', to: '2026-12-18' })).map((a) => a.name);
    expect(names).toEqual(['Earlier', 'Later']);
  });

  it('T-FAKE-18 failNext makes exactly one call fail', async () => {
    const service = createFakeActivityService();
    service.failNext(new Error('offline'));
    await expect(service.list()).rejects.toThrow('offline');
    await expect(service.list()).resolves.toEqual([]);
  });
});

describe('other doubles', () => {
  it('T-FAKE-20 phrases: nine seeded cards by default, in order; can be made to fail', async () => {
    const service = createFakePhraseService();
    expect((await service.list()).map((p) => p.id)).toEqual(SEED_PHRASES.map((p) => p.id));
    service.failWith(new Error('down'));
    await expect(service.list()).rejects.toThrow('down');
  });

  it('T-FAKE-21 speech: one phrase at a time; stop ends the current one', async () => {
    const speech = createFakeSpeechService();
    const first = speech.speak('Hello!');
    expect(speech.getStatus()).toBe('speaking');
    const second = speech.speak('I need a break.');
    await expect(first).resolves.toBeUndefined(); // stopped by the second
    await speech.stop();
    await expect(second).resolves.toBeUndefined();
    expect(speech.getStatus()).toBe('idle');
    expect(speech.spoken).toEqual(['Hello!', 'I need a break.']);
  });

  it('T-FAKE-22 speech unavailable: speak rejects', async () => {
    await expect(createFakeSpeechService(false).speak('Hi')).rejects.toThrow(/not available/);
  });

  it('T-FAKE-23 chat: trims, ignores blank text, keeps order, clears', () => {
    const chat = createFakeChatService();
    expect(chat.send('me', '   ')).toBeNull();
    chat.send('me', ' Hi ');
    chat.send('them', 'Hello');
    expect(chat.list().map((m) => [m.speaker, m.text])).toEqual([['me', 'Hi'], ['them', 'Hello']]);
    chat.clear();
    expect(chat.list()).toEqual([]);
  });

  it('T-FAKE-24 notifications: show, dismiss, and tell subscribers', () => {
    const service = createFakeNotificationService();
    const seen: number[] = [];
    const stop = service.subscribe(() => seen.push(service.list().length));
    const id = service.show({ tone: 'success', message: 'Task deleted', persistent: true });
    service.dismiss('unknown');
    service.dismiss(id);
    stop();
    service.show({ tone: 'info', message: 'After unsubscribe', persistent: false });
    expect(seen).toEqual([1, 0]);
  });

  it('T-FAKE-25 local planning never claims the plan was saved', async () => {
    const planning = createFakePlanningService();
    expect(planning.mode).toBe('local-preview');
    expect(await planning.generate({ date: '2026-12-17' })).toEqual(plan);
    const result = await planning.adopt({ date: '2026-12-17', items: [] });
    expect(result).toEqual({ persisted: false, reason: 'local-preview' });
  });
});
