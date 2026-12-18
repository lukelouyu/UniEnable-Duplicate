// M7 "Quick add": the rules that turn the three answers on the Add activity screen (name, When,
// Must / Should / Nice) into the task the API saves (POST /api/activities).
//
// Luke's decisions (16 Dec 2026), because the API needs fields the design doesn't ask for:
// - every new task is "Any time in a window": 08:00–22:00, 30 minutes, demand MEDIUM;
// - When → date: Today +0, Tomorrow +1, This week +6, Later +14 days;
// - ratings come from quickAdd.ts (startingkit/PLANNER_ALGORITHM.md section 7).
import { addDays } from './dates';
import { ratingsFromWords, type Importance, type When } from './quickAdd';
import type { NewActivity } from './types';

/** The longest name the API accepts (characters, after trimming). */
export const TASK_NAME_MAX = 120;

/** The window, length and demand every quick-added task gets. */
export const QUICK_ADD_DEFAULTS = {
  startTime: '08:00', endTime: '22:00', durationMin: 30, demand: 'MEDIUM',
} as const;

/** The When choices, in screen order, with how many days from today each one means. */
export const WHEN_OPTIONS: readonly { id: When; label: string; days: number }[] = [
  { id: 'today', label: 'Today', days: 0 },
  { id: 'tomorrow', label: 'Tomorrow', days: 1 },
  { id: 'week', label: 'This week', days: 6 },
  { id: 'later', label: 'Later', days: 14 },
];

/** The importance choices, in screen order. */
export const IMPORTANCE_OPTIONS: readonly { id: Importance; label: string }[] = [
  { id: 'must', label: 'Must do' },
  { id: 'should', label: 'Should do' },
  { id: 'nice', label: 'Nice to do' },
];

/** What the student chose on the Add activity screen. */
export interface QuickAddAnswers {
  name: string;
  when: When;
  importance: Importance;
}

/**
 * Checks a task name like the API does (1–120 characters once spaces at the ends are removed).
 * @param name - What the student typed.
 * @returns A plain sentence saying how to fix it, or null when it's fine.
 */
export function taskNameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Type a name for the activity.';
  if (trimmed.length > TASK_NAME_MAX) {
    return `Use ${TASK_NAME_MAX} characters or fewer. This name has ${trimmed.length}.`;
  }
  return null;
}

/**
 * The date a When choice means.
 * @param when - The choice.
 * @param today - Today's date (YYYY-MM-DD).
 * @returns The date.
 */
export function dateForWhen(when: When, today: string): string {
  const option = WHEN_OPTIONS.find((o) => o.id === when) ?? WHEN_OPTIONS[0];
  return addDays(today, option.days);
}

/**
 * Builds the body of POST /api/activities. Never sends an id, completed, priorityScore or
 * planned times: the API sets those itself.
 * @param answers - The checked answers (call taskNameProblem first).
 * @param today - Today's date.
 * @returns The new task.
 */
export function buildNewTask({ name, when, importance }: QuickAddAnswers, today: string): NewActivity {
  return {
    name: name.trim(),
    date: dateForWhen(when, today),
    ...QUICK_ADD_DEFAULTS,
    ...ratingsFromWords(importance, when),
  };
}

/**
 * Track C: adds the chosen reminder to a new task. No reminder (null) sends nothing, so the
 * body stays exactly as before when reminders are off.
 * @param task - The new task.
 * @param minutes - Minutes before the start, or null.
 * @returns The task, with reminderMinutes when one was chosen.
 */
export function withReminder(task: NewActivity, minutes: number | null): NewActivity {
  return minutes === null ? task : { ...task, reminderMinutes: minutes };
}
