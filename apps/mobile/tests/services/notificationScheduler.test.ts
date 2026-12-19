// Track C: the reminder scheduler. It works out reminders from the task list and keeps the phone's
// scheduled notifications in step with it, with a fake notification driver.
import { describe, expect, it, jest } from '@jest/globals';
import {
  createNotificationScheduler, plannedReminders, PRIVATE_BODY, PRIVATE_BREAK_BODY, type PlannedReminder, type ReminderDriver,
  type ReminderPermission,
} from '../../src/services/notificationScheduler';
import type { Activity } from '../../src/types';

// 18 Dec 2026, 09:00 in Singapore (UTC+8).
const NOW = new Date('2026-12-18T01:00:00Z');

function task(fields: Partial<Activity> = {}): Activity {
  return {
    id: 'a1', name: 'Essay draft', date: '2026-12-18', startTime: '14:00', endTime: '16:00', demand: 'LOW',
    importance: null, urgency: null, commitment: null, completed: false, priorityScore: null, reminderMinutes: 15,
    ...fields,
  };
}

/** A phone's notification list, in memory. */
function fakeDriver(permission: ReminderPermission = 'granted') {
  const scheduled = new Map<string, PlannedReminder>();
  const state = { permission, afterRequest: 'granted' as ReminderPermission, failSchedule: false };
  const driver: ReminderDriver = {
    getPermission: jest.fn(async () => state.permission),
    requestPermission: jest.fn(async () => {
      state.permission = state.afterRequest;
      return state.permission;
    }),
    scheduledIds: jest.fn(async () => [...scheduled.keys()]),
    cancel: jest.fn(async (id: string) => {
      scheduled.delete(id);
    }),
    schedule: jest.fn(async (reminder: PlannedReminder) => {
      if (state.failSchedule) throw new Error('boom');
      scheduled.set(reminder.id, reminder);
    }),
  };
  return { driver, scheduled, state };
}

function setup(permission: ReminderPermission = 'granted', tasks: Activity[] = [task()]) {
  const fake = fakeDriver(permission);
  const list = { tasks };
  const load = jest.fn(async () => list.tasks);
  const scheduler = createNotificationScheduler({ driver: fake.driver, loadActivities: load, now: () => NOW });
  return { ...fake, list, load, scheduler };
}

describe('plannedReminders', () => {
  it('T-REM-01 reminds the set minutes before the start, in Singapore time', () => {
    const [r] = plannedReminders([task()], NOW, 'private');
    expect(r.id).toBe('reminder:a1');
    expect(r.fireAt.toISOString()).toBe('2026-12-18T05:45:00.000Z'); // 13:45 SGT
  });

  it('T-REM-02 uses the adopted plan start when there is one', () => {
    const [r] = plannedReminders([task({ plannedStart: '15:00', plannedEnd: '15:30' })], NOW, 'private');
    expect(r.fireAt.toISOString()).toBe('2026-12-18T06:45:00.000Z');
  });

  it('T-REM-03 leaves out tasks with no reminder, done tasks and reminders already past', () => {
    const got = plannedReminders([
      task({ id: 'off', reminderMinutes: undefined }),
      task({ id: 'done', completed: true }),
      task({ id: 'past', startTime: '09:10', endTime: '10:00' }), // 08:55, before now
    ], NOW, 'private');
    expect(got).toEqual([]);
  });

  it('T-REM-04 private by default: no task name on the lock screen', () => {
    const [r] = plannedReminders([task()], NOW, 'private');
    expect(r.title).toBe('UniEnable');
    expect(r.body).toBe(PRIVATE_BODY);
    expect(`${r.title} ${r.body}`).not.toContain('Essay draft');
  });

  it('T-REM-05 full detail shows the name and the start time', () => {
    const [r] = plannedReminders([task()], NOW, 'detailed');
    expect(r.title).toBe('Essay draft');
    expect(r.body).toBe('Starts at 14:00, in 15 minutes.');
  });

  it('T-REM-06 keeps only the soonest ones, so the phone\'s limit is never reached', () => {
    const many = Array.from({ length: 80 }, (_, i) => task({ id: `t${i}`, date: `2027-01-${String((i % 28) + 1).padStart(2, '0')}` }));
    const got = plannedReminders(many, NOW, 'private', 50);
    expect(got).toHaveLength(50);
    expect(got[0].fireAt.getTime()).toBeLessThanOrEqual(got[49].fireAt.getTime());
  });
});

describe('notification scheduler', () => {
  it('T-REM-10 refresh schedules each reminder once', async () => {
    const { scheduler, scheduled } = setup();
    expect(await scheduler.refresh()).toBe('scheduled');
    expect([...scheduled.keys()]).toEqual(['reminder:a1']);
  });

  it('T-REM-11 rescheduling never leaves a duplicate or a stale reminder', async () => {
    const { scheduler, scheduled, list } = setup();
    await scheduler.refresh();
    list.tasks = [task({ startTime: '15:00', endTime: '16:00' }), task({ id: 'a2', name: 'Lab' })];
    await Promise.all([scheduler.refresh(), scheduler.refresh()]); // two edits at once
    expect([...scheduled.keys()].sort()).toEqual(['reminder:a1', 'reminder:a2']);
    expect(scheduled.get('reminder:a1')?.fireAt.toISOString()).toBe('2026-12-18T06:45:00.000Z');
  });

  it('T-REM-12 a done or deleted task loses its reminder', async () => {
    const { scheduler, scheduled, list } = setup('granted', [task(), task({ id: 'a2' })]);
    await scheduler.refresh();
    list.tasks = [task({ completed: true })]; // a1 done, a2 deleted
    await scheduler.refresh();
    expect(scheduled.size).toBe(0);
  });

  it('T-REM-13 without permission nothing is scheduled and nothing is asked', async () => {
    const { scheduler, scheduled, driver } = setup('denied');
    expect(await scheduler.refresh()).toBe('no-permission');
    expect(scheduled.size).toBe(0);
    expect(driver.requestPermission).not.toHaveBeenCalled();
  });

  it('T-REM-14 asking for permission is deniable; when granted, reminders are scheduled', async () => {
    const denied = setup('undetermined');
    denied.state.afterRequest = 'denied';
    expect(await denied.scheduler.requestPermission()).toBe('denied');
    expect(denied.scheduled.size).toBe(0);

    const granted = setup('undetermined');
    expect(await granted.scheduler.requestPermission()).toBe('granted');
    expect(granted.scheduled.size).toBe(1);
  });

  it('T-REM-15 changing privacy rewrites the scheduled reminders', async () => {
    const { scheduler, scheduled } = setup();
    expect(scheduler.getPrivacy()).toBe('private');
    await scheduler.refresh();
    await scheduler.setPrivacy('detailed');
    expect(scheduled.get('reminder:a1')?.title).toBe('Essay draft');
    await scheduler.setPrivacy('private');
    expect(scheduled.get('reminder:a1')?.body).toBe(PRIVATE_BODY);
  });

  it('T-REM-16 fails soft when the task list can\'t be loaded (offline): the old reminders stay', async () => {
    const { scheduler, scheduled, load, list } = setup();
    await scheduler.refresh();
    load.mockRejectedValueOnce(new Error('offline'));
    expect(await scheduler.refresh()).toBe('failed');
    expect(scheduled.size).toBe(1);
    list.tasks = []; // the edit made offline arrives with the next sync
    expect(await scheduler.refresh()).toBe('scheduled');
    expect(scheduled.size).toBe(0);
  });

  it('T-REM-17 fails soft when the phone refuses to schedule', async () => {
    const { scheduler, state } = setup();
    state.failSchedule = true;
    await expect(scheduler.refresh()).resolves.toBe('failed');
  });

  it('T-REM-18 leaves notifications that are not reminders alone', async () => {
    const { scheduler, scheduled, driver } = setup();
    scheduled.set('something-else', { id: 'something-else', fireAt: NOW, title: '', body: '' });
    await scheduler.refresh();
    expect(driver.cancel).not.toHaveBeenCalledWith('something-else');
  });
});

describe('break prompt (Track F)', () => {
  const AT = new Date('2026-12-18T02:00:00Z');

  it('T-FOC-30 private by default: no task name', async () => {
    const { scheduler, scheduled } = setup();
    expect(await scheduler.notifyBreakOver(AT, 'Essay draft')).toBe('scheduled');
    const b = scheduled.get('focus:break');
    expect(b?.body).toBe(PRIVATE_BREAK_BODY);
    expect(`${b?.title} ${b?.body}`).not.toContain('Essay draft');
  });

  it('T-FOC-31 uses the same privacy setting as reminders', async () => {
    const { scheduler, scheduled } = setup();
    await scheduler.setPrivacy('detailed');
    await scheduler.notifyBreakOver(AT, 'Essay draft');
    expect(scheduled.get('focus:break')?.title).toBe('Essay draft');
  });

  it('T-FOC-32 only one at a time, cancelled on demand, and reminder refreshes leave it alone', async () => {
    const { scheduler, scheduled } = setup();
    await scheduler.notifyBreakOver(AT, 'A');
    await scheduler.notifyBreakOver(new Date(AT.getTime() + 60_000), 'A');
    await scheduler.refresh();
    expect([...scheduled.keys()].filter((k) => k === 'focus:break')).toHaveLength(1);
    await scheduler.cancelBreakOver();
    expect(scheduled.has('focus:break')).toBe(false);
  });

  it('T-FOC-33 without permission nothing is scheduled and nothing is asked', async () => {
    const { scheduler, scheduled, driver } = setup('undetermined');
    expect(await scheduler.notifyBreakOver(AT, 'A')).toBe('no-permission');
    expect(scheduled.size).toBe(0);
    expect(driver.requestPermission).not.toHaveBeenCalled();
  });
});
