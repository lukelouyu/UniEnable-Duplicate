// Decision D7: the M1b demo services. The mock reads like the API; everything not built yet
// fails loudly instead of pretending to work.
import { describe, expect, it } from '@jest/globals';
import { addDays } from '../../src/dates';
import { createAppServices } from '../../src/services/appServices';
import { fakeApiClient } from '../mocks/fakeApiClient';
import {
  createMockActivityService, demoActivities, priorityScoreOf,
} from '../../src/services/mockActivityService';
import { ServiceNotReadyError } from '../../src/services/notReady';
import { minimalNewActivity } from '../fixtures/activities';
import { flexibleTask, TODAY } from '../fixtures/taskBuilder';

describe('mock activity service', () => {
  it('T-MOCK-01 priorityScoreOf = urgency² × (importance + commitment); null if any rating is missing', () => {
    expect(priorityScoreOf({ urgency: 5, importance: 5, commitment: 4 })).toBe(225);
    expect(priorityScoreOf({ urgency: 1, importance: 1, commitment: 1 })).toBe(2);
    expect(priorityScoreOf({ urgency: null, importance: 5, commitment: 4 })).toBeNull();
    expect(priorityScoreOf({ urgency: 5, importance: null, commitment: 4 })).toBeNull();
    expect(priorityScoreOf({ urgency: 5, importance: 5, commitment: null })).toBeNull();
  });

  it('T-MOCK-02 list filters by inclusive from/to and sorts like the API', async () => {
    const service = createMockActivityService([
      flexibleTask({ name: 'before', date: '2026-12-15' }),
      flexibleTask({ name: 'low', urgency: 1 }),
      flexibleTask({ name: 'high', urgency: 5 }),
      flexibleTask({ name: 'last day', date: '2026-12-22', urgency: 2 }),
      flexibleTask({ name: 'after', date: '2026-12-23' }),
    ]);
    const items = await service.list({ from: TODAY, to: '2026-12-22', order: 'priority' });
    expect(items.map((a) => a.name)).toEqual(['high', 'last day', 'low']);
    expect(await service.list()).toHaveLength(5);
  });

  it('T-MOCK-03 hands out copies: changing a result does not change the service', async () => {
    const service = createMockActivityService([flexibleTask({ name: 'original' })]);
    const [first] = await service.list();
    first.name = 'changed';
    expect((await service.list())[0].name).toBe('original');
  });

  it('T-MOCK-04 every change method rejects with ServiceNotReadyError', async () => {
    const service = createMockActivityService([]);
    await expect(service.create(minimalNewActivity)).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(service.setCompleted('x', true)).rejects.toThrow("Changing tasks isn't ready yet.");
    await expect(service.update('x', { name: 'y' })).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(service.remove('x')).rejects.toBeInstanceOf(ServiceNotReadyError);
  });

  it('T-MOCK-05 demo tasks: built around the given day, unique ids, API scores, every case covered', () => {
    const tasks = demoActivities(TODAY);
    expect(new Set(tasks.map((t) => t.id)).size).toBe(tasks.length);
    tasks.forEach((t) => expect(t.priorityScore).toBe(priorityScoreOf(t)));
    const today = tasks.filter((t) => t.date === TODAY);
    expect(today.filter((t) => t.durationMin !== undefined && !t.completed).length).toBeGreaterThan(3); // "more to do"
    expect(today.some((t) => t.durationMin === undefined)).toBe(true); // fixed
    expect(today.some((t) => t.completed)).toBe(true); // done
    expect(today.some((t) => t.priorityScore === null)).toBe(true); // no priority
    expect(today.some((t) => t.plannedStart && t.plannedEnd)).toBe(true); // planned
    expect(tasks.some((t) => t.date === addDays(TODAY, 7))).toBe(true); // just outside 7 days
    tasks.forEach((t) => expect(t.endTime > t.startTime).toBe(true));
  });
});

describe('demo services', () => {
  const services = createAppServices(fakeApiClient());

  it('T-MOCK-06 the demo tasks: 6 for today (used by tests since M6; the app reads the API)', async () => {
    expect(await createMockActivityService(demoActivities(TODAY)).list({ from: TODAY, to: TODAY })).toHaveLength(6);
    expect(await services.activities.list()).toEqual([]); // app services: from the (fake) API
  });

  it('T-MOCK-07 services not built yet fail loudly and say so', async () => {
    expect(await services.phrases.list()).toEqual([]); // from the (fake) API since M4
    await expect(services.planning.generate({ date: TODAY })).rejects.toBeInstanceOf(ServiceNotReadyError);
    await expect(services.planning.adopt({ date: TODAY, items: [] })).rejects.toBeInstanceOf(ServiceNotReadyError);
    expect(() => services.notifications.show({ tone: 'info', message: 'x', persistent: false })).toThrow(ServiceNotReadyError);
    expect(() => services.notifications.dismiss('x')).toThrow(ServiceNotReadyError);
  });

  it('T-MOCK-08 the safe read-only answers are honest and empty', () => {
    expect(services.speech.getStatus()).toBe('idle');
    expect(services.chat.list()).toEqual([]);
    expect(services.notifications.list()).toEqual([]);
    expect(services.planning.mode).toBe('local-preview');
    const unsubscribe = services.notifications.subscribe(() => undefined);
    expect(unsubscribe()).toBeUndefined();
  });
});
