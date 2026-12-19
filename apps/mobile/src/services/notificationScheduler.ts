// Track C: reminders for planned tasks, as local notifications on this phone.
//
// The task list on the API is the source of truth. Each task may have reminderMinutes; this file
// works out which reminders should exist and makes the phone's scheduled notifications match:
// every refresh cancels this app's reminders and schedules the wanted ones again, one refresh at a
// time, so there is never a duplicate or a stale reminder. Nothing here is sent to the API, and no
// push server or push token is used. A notification is never the only signal: Up next and the task
// list still show everything.
//
// Every call fails soft: a problem gives 'failed' (or keeps the old reminders), never an error
// that would stop a screen.
import type { Activity } from '../types';

/** What the lock screen shows. 'private' (the default) hides the task name. */
export type ReminderPrivacy = 'private' | 'detailed';

/** Whether the phone lets the app show notifications. */
export type ReminderPermission = 'granted' | 'denied' | 'undetermined';

/** How a refresh went. */
export type ReminderResult = 'scheduled' | 'no-permission' | 'failed';

/** One reminder the phone should show. */
export interface PlannedReminder {
  /** "reminder:<task id>", so a task never has two. */
  id: string;
  fireAt: Date;
  title: string;
  body: string;
}

/** The phone's notification calls (expo-notifications in the app; tests pass a fake). */
export interface ReminderDriver {
  getPermission(): Promise<ReminderPermission>;
  /** Shows the system prompt (or answers at once if the student already chose). */
  requestPermission(): Promise<ReminderPermission>;
  /** The ids of every scheduled notification. */
  scheduledIds(): Promise<string[]>;
  cancel(id: string): Promise<void>;
  schedule(reminder: PlannedReminder): Promise<void>;
}

/** The reminder service screens use (through useServices()). */
export interface ReminderService {
  getPermission(): Promise<ReminderPermission>;
  /** Asks the student, in context. Deniable: if they say no, everything else still works. */
  requestPermission(): Promise<ReminderPermission>;
  getPrivacy(): ReminderPrivacy;
  /** Changes the lock-screen detail and rewrites the scheduled reminders. */
  setPrivacy(privacy: ReminderPrivacy): Promise<ReminderResult>;
  /** Reloads the tasks and makes the scheduled reminders match. Call after every data change. */
  refresh(): Promise<ReminderResult>;
  /**
   * Track F: one "your break is over" prompt at `at`, worded by the privacy setting. Never asks for
   * permission; without it nothing is scheduled. Replaces any earlier break prompt.
   * @param taskName - Shown only when the student chose to show task names.
   */
  notifyBreakOver(at: Date, taskName: string): Promise<ReminderResult>;
  /** Track F: cancels the break prompt (skipped break, paused, or left the timer). */
  cancelBreakOver(): Promise<void>;
}

/** The private break prompt: no task name. */
export const PRIVATE_BREAK_BODY = 'Your break is over';
const BREAK_ID = 'focus:break';

/** The private lock-screen text: no task name. */
export const PRIVATE_BODY = 'Time for your task';
/** The phone keeps a limited number of alarms, so only the soonest are scheduled. */
export const MAX_REMINDERS = 50;
const PREFIX = 'reminder:';

/** The moment a task starts: its adopted plan start, or else its start time, in Singapore time. */
function startOf(task: Activity): Date {
  return new Date(`${task.date}T${task.plannedStart ?? task.startTime}:00+08:00`);
}

/**
 * The reminders that should exist for these tasks, soonest first.
 * @param tasks - The student's tasks.
 * @param now - The current moment; reminders before it are left out.
 * @param privacy - What the lock screen may show.
 * @param limit - The most to return.
 * @returns The reminders.
 */
export function plannedReminders(
  tasks: readonly Activity[],
  now: Date,
  privacy: ReminderPrivacy,
  limit: number = MAX_REMINDERS,
): PlannedReminder[] {
  const wanted: PlannedReminder[] = [];
  for (const task of tasks) {
    const minutes = task.reminderMinutes;
    if (task.completed || minutes === undefined) continue;
    const fireAt = new Date(startOf(task).getTime() - minutes * 60_000);
    if (Number.isNaN(fireAt.getTime()) || fireAt.getTime() <= now.getTime()) continue;
    const at = task.plannedStart ?? task.startTime;
    wanted.push(privacy === 'detailed'
      ? { id: PREFIX + task.id, fireAt, title: task.name, body: `Starts at ${at}, in ${minutes} minutes.` }
      : { id: PREFIX + task.id, fireAt, title: 'UniEnable', body: PRIVATE_BODY });
  }
  wanted.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return wanted.slice(0, limit);
}

/** What the scheduler needs. */
export interface SchedulerDeps {
  driver: ReminderDriver;
  /** The tasks from today on (from the API). */
  loadActivities: () => Promise<Activity[]>;
  now?: () => Date;
}

/**
 * Makes the reminder service.
 * @param deps - The phone's notification calls and where the tasks come from.
 * @returns The service.
 */
export function createNotificationScheduler(deps: SchedulerDeps): ReminderService {
  const now = deps.now ?? (() => new Date());
  // Kept for this app session only: the app stores nothing else on the phone (AGENTS.md), so
  // after a restart it is private again, which is the safe default.
  let privacy: ReminderPrivacy = 'private';
  let queue: Promise<unknown> = Promise.resolve();

  /** Runs one refresh after another, never two at once. */
  function serial(job: () => Promise<ReminderResult>): Promise<ReminderResult> {
    const run = queue.then(job, job);
    queue = run.catch(() => undefined);
    return run;
  }

  async function sync(): Promise<ReminderResult> {
    try {
      if (await deps.driver.getPermission() !== 'granted') return 'no-permission';
      const tasks = await deps.loadActivities(); // offline: fails here, so the old reminders stay
      const wanted = plannedReminders(tasks, now(), privacy);
      const ours = (await deps.driver.scheduledIds()).filter((id) => id.startsWith(PREFIX));
      for (const id of ours) await deps.driver.cancel(id);
      for (const reminder of wanted) await deps.driver.schedule(reminder);
      return 'scheduled';
    } catch {
      return 'failed';
    }
  }

  return {
    getPermission: async () => {
      try {
        return await deps.driver.getPermission();
      } catch {
        return 'denied';
      }
    },
    requestPermission: async () => {
      let answer: ReminderPermission;
      try {
        answer = await deps.driver.requestPermission();
      } catch {
        return 'denied';
      }
      if (answer === 'granted') await serial(sync);
      return answer;
    },
    getPrivacy: () => privacy,
    setPrivacy: (next) => {
      privacy = next;
      return serial(sync);
    },
    refresh: () => serial(sync),
    notifyBreakOver: (at, taskName) => serial(async () => {
      try {
        if (await deps.driver.getPermission() !== 'granted') return 'no-permission';
        if ((await deps.driver.scheduledIds()).includes(BREAK_ID)) await deps.driver.cancel(BREAK_ID);
        await deps.driver.schedule(privacy === 'detailed'
          ? { id: BREAK_ID, fireAt: at, title: taskName, body: 'Break over. Start the next round when you’re ready.' }
          : { id: BREAK_ID, fireAt: at, title: 'UniEnable', body: PRIVATE_BREAK_BODY });
        return 'scheduled';
      } catch {
        return 'failed';
      }
    }),
    cancelBreakOver: async () => {
      await serial(async () => {
        try {
          if ((await deps.driver.scheduledIds()).includes(BREAK_ID)) await deps.driver.cancel(BREAK_ID);
          return 'scheduled';
        } catch {
          return 'failed';
        }
      });
    },
  };
}
