// The grey second line on a task card. Plain facts from the task (decision D4):
// the planned slot and the original window use different words, so they can't be mixed up.
import { isFlexible } from './activityOrder';
import { dayLabel } from './dates';
import type { Activity } from './types';

/** Options for describeActivity. */
export interface DescribeOptions {
  /** Today's date, for 'Today' / 'Tomorrow' / 'Fri 18 Dec'. */
  today: string;
  /** Add the day. True when the screen shows more than one day. */
  showDay: boolean;
}

const SEPARATOR = ' · ';

/**
 * The detail line of a task, e.g.
 * - flexible: 'Priority 96 · 50 min · Planned 08:05 – 08:55 · Between 08:00 and 12:00'
 * - no ratings: 'No priority yet · 10 min · Between 09:00 and 17:00'
 * - set time: 'Tomorrow · 10:00 – 11:00 · Set time' (glossary word, not "Fixed")
 * - done: '… · Done'
 * @param activity - The task.
 * @param options - Today's date and whether to show the day.
 * @returns The line.
 */
export function describeActivity(activity: Activity, { today, showDay }: DescribeOptions): string {
  const parts: string[] = [];
  if (showDay) parts.push(dayLabel(activity.date, today));
  if (isFlexible(activity)) {
    parts.push(activity.priorityScore === null ? 'No priority yet' : `Priority ${activity.priorityScore}`);
    parts.push(`${activity.durationMin} min`);
    if (activity.plannedStart && activity.plannedEnd) {
      parts.push(`Planned ${activity.plannedStart} – ${activity.plannedEnd}`);
    }
    parts.push(`Between ${activity.startTime} and ${activity.endTime}`);
  } else {
    parts.push(`${activity.startTime} – ${activity.endTime}`, 'Set time');
  }
  if (activity.completed) parts.push('Done');
  return parts.join(SEPARATOR);
}
