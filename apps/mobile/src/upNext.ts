// Home "Up next today": picks the next thing today that has real times.
// A fixed event has set times; a flexible task has real times only after "Use this plan".
import type { Activity } from './types';

/** The task that is up next, with the times to show. */
export interface UpNext {
  task: Activity;
  /** HH:mm. */
  start: string;
  /** HH:mm. */
  end: string;
}

/** A task's real times, or null if it has none (flexible and not planned, or half a plan). */
function realTimes(task: Activity): { start: string; end: string } | null {
  if (task.durationMin === undefined) return { start: task.startTime, end: task.endTime };
  if (task.plannedStart && task.plannedEnd) return { start: task.plannedStart, end: task.plannedEnd };
  return null;
}

/**
 * The next task with real times that isn't done and hasn't ended.
 * @param items - Today's tasks.
 * @param now - The time now, HH:mm (24-hour). A task ending exactly now has ended.
 * @returns The earliest start (then earliest end, then name), or null if there is none.
 */
export function nextActivity(items: readonly Activity[], now: string): UpNext | null {
  const candidates: UpNext[] = [];
  for (const task of items) {
    const times = realTimes(task);
    if (!task.completed && times && times.end > now) candidates.push({ task, ...times });
  }
  candidates.sort((a, b) => a.start.localeCompare(b.start)
    || a.end.localeCompare(b.end)
    || a.task.name.localeCompare(b.task.name));
  return candidates[0] ?? null;
}
