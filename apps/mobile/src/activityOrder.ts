// How tasks are filtered, sorted and grouped for the Today screen.
// The filter and sort rules copy the API (unienabler-backend core/activities.py sort_items and
// GET /api/activities ?from&to), so the mock in M1b and the real API in M6 give the same order.
import type { Activity, ActivityOrder, Demand } from './types';

const DEMAND_RANK: Record<Demand, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };

/**
 * Compares two tasks by date, then start time (the API's chronological order).
 * @param a - First task.
 * @param b - Second task.
 * @returns Negative if a comes first, positive if b does, 0 if equal.
 */
export function byDateAndStart(a: Activity, b: Activity): number {
  return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
}

/**
 * Sorts tasks like GET /api/activities?order=…:
 * - chronological (default): date, then start time;
 * - priority: highest priorityScore first, tasks with no score last, ties by date then start time;
 * - demand: HIGH, MEDIUM, LOW, ties by date then start time.
 * The sort is stable, and the input is not changed.
 * @param items - The tasks.
 * @param order - The order.
 * @returns A new, sorted list.
 */
export function sortActivities(items: readonly Activity[], order: ActivityOrder = 'chronological'): Activity[] {
  const score = (a: Activity) => a.priorityScore ?? -1;
  const compare = {
    chronological: byDateAndStart,
    priority: (a: Activity, b: Activity) => score(b) - score(a) || byDateAndStart(a, b),
    demand: (a: Activity, b: Activity) => DEMAND_RANK[b.demand] - DEMAND_RANK[a.demand] || byDateAndStart(a, b),
  }[order];
  return [...items].sort(compare);
}

/**
 * Keeps the tasks between two dates, both included (the API's ?from= and ?to=).
 * @param items - The tasks.
 * @param from - First day kept, or undefined for no lower limit.
 * @param to - Last day kept, or undefined for no upper limit.
 * @returns The tasks in the range.
 */
export function inDateRange(items: readonly Activity[], from?: string, to?: string): Activity[] {
  return items.filter((a) => (!from || a.date >= from) && (!to || a.date <= to));
}

/**
 * A flexible task has a length (`durationMin`) and can be planned. Without one it's a fixed
 * event with set times, like a class (API.md, Plan my day).
 * @param a - The task.
 * @returns True for a flexible task.
 */
export function isFlexible(a: Activity): boolean {
  return a.durationMin !== undefined;
}

/** How many cards Do next shows (the design shows 3). */
export const DO_NEXT_LIMIT = 3;

/** The Today screen's sections. */
export interface TodaySections {
  /** Up to 3 flexible tasks not done, in priority order. */
  doNext: Activity[];
  /** How many more flexible tasks not done didn't fit in Do next. */
  moreToDo: number;
  /** Fixed events, done or not, by date then start time. */
  schedule: Activity[];
  /** Flexible tasks that are done, by date then start time. */
  done: Activity[];
}

/**
 * Splits tasks into the Today screen's sections (decisions D1–D3 in docs/M1B_REQUIREMENTS_AND_TESTS.md).
 * @param items - The tasks for the chosen range, in any order.
 * @returns The sections.
 */
export function todaySections(items: readonly Activity[]): TodaySections {
  const toDo = sortActivities(items.filter((a) => isFlexible(a) && !a.completed), 'priority');
  return {
    doNext: toDo.slice(0, DO_NEXT_LIMIT),
    moreToDo: Math.max(0, toDo.length - DO_NEXT_LIMIT),
    schedule: sortActivities(items.filter((a) => !isFlexible(a)), 'chronological'),
    done: sortActivities(items.filter((a) => isFlexible(a) && a.completed), 'chronological'),
  };
}
