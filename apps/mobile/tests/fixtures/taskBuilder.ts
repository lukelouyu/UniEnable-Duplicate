// Builds made-up tasks for M1b tests. Every test date is around TODAY, a fixed day, so results
// never depend on the real calendar.
import { priorityScoreOf } from '../../src/services/mockActivityService';
import type { Activity } from '../../src/types';

/** The fixed "today" used by M1b tests (a Wednesday). */
export const TODAY = '2026-12-16';

let counter = 0;

/**
 * A flexible task (has durationMin). priorityScore is worked out like the API, unless given.
 * @param overrides - Fields to change.
 * @returns The task.
 */
export function flexibleTask(overrides: Partial<Activity> = {}): Activity {
  counter += 1;
  const base = {
    id: `t-${counter}`,
    name: `Task ${counter}`,
    date: TODAY,
    startTime: '09:00',
    endTime: '17:00',
    demand: 'MEDIUM' as const,
    importance: 3,
    urgency: 3,
    commitment: 3,
    completed: false,
    durationMin: 30,
    ...overrides,
  };
  return { priorityScore: priorityScoreOf(base), ...base };
}

/**
 * A fixed event (no durationMin).
 * @param overrides - Fields to change.
 * @returns The task.
 */
export function fixedTask(overrides: Partial<Activity> = {}): Activity {
  const { durationMin: _unused, ...task } = flexibleTask({ startTime: '10:00', endTime: '11:00', ...overrides });
  return overrides.durationMin === undefined ? task : { ...task, durationMin: overrides.durationMin };
}
