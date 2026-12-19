// Track C: every data change that succeeds is followed by one reminder refresh, and reminders
// exist only when remindersEnabled is on.
import {
  describe, expect, it, jest,
} from '@jest/globals';
import { createAppServices } from '../../src/services/appServices';
import { withReminders } from '../../src/services/withReminders';
import type { ReminderDriver, ReminderService } from '../../src/services/notificationScheduler';
import type { Services } from '../../src/services/ServiceContext';
import { createFakeActivityService, createFakePlanningService, createFakeServices } from '../mocks/fakeServices';
import { fakeApiClient } from '../mocks/fakeApiClient';

const mockFlagsOn = new Set<string>();
jest.mock('../../src/featureFlags', () => ({ isEnabled: (flag: string) => mockFlagsOn.has(flag) }));

function fakeReminders(): ReminderService & { refresh: jest.Mock<() => Promise<'scheduled'>> } {
  return {
    getPermission: async () => 'granted',
    requestPermission: async () => 'granted',
    getPrivacy: () => 'private',
    setPrivacy: async () => 'scheduled',
    refresh: jest.fn(async () => 'scheduled' as const),
    notifyBreakOver: jest.fn(async () => 'scheduled' as const),
    cancelBreakOver: jest.fn(async () => undefined),
  };
}

function fakeDriver(): ReminderDriver {
  return {
    getPermission: jest.fn(async () => 'granted' as const),
    requestPermission: jest.fn(async () => 'granted' as const),
    scheduledIds: jest.fn(async () => []),
    cancel: jest.fn(async () => undefined),
    schedule: jest.fn(async () => undefined),
  };
}

const NEW = { name: 'Read', date: '2026-12-20', startTime: '09:00', endTime: '10:00', demand: 'LOW' as const, reminderMinutes: 15 };

describe('withReminders', () => {
  function setup(extra: Partial<Services> = {}) {
    const reminders = fakeReminders();
    const services = withReminders(createFakeServices({
      activities: createFakeActivityService(), planning: createFakePlanningService(), ...extra,
    }), reminders);
    return { reminders, services };
  }

  it('T-REM-20 add, edit, done and delete each refresh the reminders once', async () => {
    const { reminders, services } = setup();
    const task = await services.activities.create(NEW);
    expect(reminders.refresh).toHaveBeenCalledTimes(1);
    await services.activities.update(task.id, { reminderMinutes: 30 });
    await services.activities.setCompleted(task.id, true);
    await services.activities.remove(task.id);
    expect(reminders.refresh).toHaveBeenCalledTimes(4);
  });

  it('T-REM-21 Use this plan refreshes; making a plan or reading the list does not', async () => {
    const { reminders, services } = setup();
    await services.activities.list();
    await services.planning.generate({ date: '2026-12-20' } as never);
    expect(reminders.refresh).not.toHaveBeenCalled();
    await services.planning.adopt({ date: '2026-12-20', items: [] } as never);
    expect(reminders.refresh).toHaveBeenCalledTimes(1);
  });

  it('T-REM-22 series and NUSMods changes refresh too', async () => {
    const series = {
      create: jest.fn(async () => ({}) as never), get: jest.fn(async () => ({}) as never),
      update: jest.fn(async () => ({}) as never), remove: jest.fn(async () => undefined),
    };
    const nusmods = {
      preview: jest.fn(async () => ({}) as never), importEntries: jest.fn(async () => ({}) as never),
      compare: jest.fn(async () => ({}) as never), applyReimport: jest.fn(async () => ({}) as never),
      list: jest.fn(async () => []), remove: jest.fn(async () => undefined),
    };
    const { reminders, services } = setup({ series, nusmods });
    const series2 = services.series as NonNullable<Services['series']>;
    const nusmods2 = services.nusmods as NonNullable<Services['nusmods']>;
    await series2.update('s', 'all', null, { name: 'x' });
    await series2.remove('s', 'future', 'a');
    await nusmods2.compare('b', 'l');
    expect(reminders.refresh).toHaveBeenCalledTimes(2);
    await nusmods2.applyReimport('b', 'l');
    await nusmods2.remove('b');
    expect(reminders.refresh).toHaveBeenCalledTimes(4);
  });

  it('T-REM-23 a change that fails does not refresh, and the error still reaches the screen', async () => {
    const { reminders, services } = setup();
    await expect(services.activities.remove('missing')).rejects.toBeDefined();
    expect(reminders.refresh).not.toHaveBeenCalled();
  });
});

describe('remindersEnabled', () => {
  it('T-REM-24 off: no reminder service and the phone is never asked', async () => {
    mockFlagsOn.clear();
    const driver = fakeDriver();
    const services = createAppServices(fakeApiClient(), undefined, driver);
    expect(services.reminders).toBeUndefined();
    await services.activities.create(NEW).catch(() => undefined);
    expect(driver.getPermission).not.toHaveBeenCalled();
    expect(driver.requestPermission).not.toHaveBeenCalled();
  });

  it('T-REM-25 on: the reminder service is there', () => {
    mockFlagsOn.add('remindersEnabled');
    expect(createAppServices(fakeApiClient(), undefined, fakeDriver()).reminders).toBeDefined();
    mockFlagsOn.clear();
  });
});
