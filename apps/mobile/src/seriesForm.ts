// Track B: the rules behind the set-time, flexible and weekly-series forms. No UI here, so it
// can be tested on its own. Every message says how to fix the problem, in plain words.
import { addDays } from './dates';
import type { Demand, NewActivity, NewSeries, SeriesScope } from './types';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Ratings a set-time class starts with: the middle value. The student may skip changing them. */
export const DEFAULT_RATING = 3;

/** A typical NUS semester: 6 teaching weeks, recess week, 7 teaching weeks. */
export const TERM_WEEKS = 14;
/** Week 7 (counting from 1) is recess week: no classes, so it starts skipped. */
export const RECESS_WEEK = 7;

/** Choices for how many weeks a series runs (teaching weeks count, recess included in 14). */
export const WEEK_OPTIONS: readonly { weeks: number; label: string }[] = [
  { weeks: 14, label: 'Whole semester (13 teaching weeks)' },
  { weeks: 6, label: 'First half (6 weeks)' },
  { weeks: 7, label: 'Second half (7 weeks)' },
];

/** Lengths offered for flexible work, in minutes. */
export const LENGTH_OPTIONS: readonly { minutes: number; label: string }[] = [
  { minutes: 30, label: '30 minutes' },
  { minutes: 60, label: '1 hour' },
  { minutes: 90, label: '1½ hours' },
  { minutes: 120, label: '2 hours' },
];

/** The three edit/delete scopes in the words the student sees (Figma 15). */
export const SCOPE_OPTIONS: readonly { id: SeriesScope; label: string }[] = [
  { id: 'one', label: 'Only this session' },
  { id: 'future', label: 'This and later sessions' },
  { id: 'all', label: 'Whole series' },
];

/** True for a real calendar date written YYYY-MM-DD. */
export function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** A problem with a typed date, or null. */
export function dateProblem(value: string): string | null {
  if (!value.trim()) return 'Type a date, like 2027-01-11.';
  return isRealDate(value.trim()) ? null : 'Type the date as year-month-day, like 2027-01-11.';
}

/** A problem with a start and end time, or null. */
export function timesProblem(start: string, end: string): string | null {
  if (!TIME.test(start.trim()) || !TIME.test(end.trim())) return 'Type times as hours:minutes, like 09:00 or 14:30.';
  if (end.trim() <= start.trim()) return 'The end time must be after the start time.';
  return null;
}

/** Minutes between two HH:mm times. */
function minutesBetween(start: string, end: string): number {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return toMin(end) - toMin(start);
}

/** What the set-time form collects. */
export interface FixedAnswers {
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  importance: number;
  demand?: Demand;
}

/** A one-off set-time task: no duration, so Plan my day keeps it where it is. */
export function buildFixedTask(a: FixedAnswers): NewActivity {
  return {
    name: a.name.trim(),
    date: a.date.trim(),
    startTime: a.startTime.trim(),
    endTime: a.endTime.trim(),
    demand: a.demand ?? 'MEDIUM',
    importance: a.importance,
    urgency: DEFAULT_RATING,
    commitment: DEFAULT_RATING,
  };
}

/** What the flexible form collects. */
export interface FlexibleAnswers {
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  minutes: number;
  importance: number;
}

/** A problem with flexible work's length, or null. */
export function lengthProblem(a: Pick<FlexibleAnswers, 'startTime' | 'endTime' | 'minutes'>): string | null {
  if (timesProblem(a.startTime, a.endTime)) return null; // the times message comes first
  return a.minutes <= minutesBetween(a.startTime.trim(), a.endTime.trim())
    ? null
    : 'The work is longer than the time window. Pick a shorter length or a wider window.';
}

/** Flexible work: a window and a length, placed by Plan my day. */
export function buildFlexibleTask(a: FlexibleAnswers): NewActivity {
  return {
    name: a.name.trim(),
    date: a.date.trim(),
    startTime: a.startTime.trim(),
    endTime: a.endTime.trim(),
    demand: 'MEDIUM',
    durationMin: a.minutes,
    importance: a.importance,
    urgency: DEFAULT_RATING,
    commitment: DEFAULT_RATING,
  };
}

/** One week of a series being built, for the review screen. */
export interface ReviewDate {
  date: string;
  /** 1-based week number. */
  week: number;
  /** Left out (holiday, recess or a date the student turned off). */
  skipped: boolean;
  /** Why it starts skipped, in words, or null. */
  reason: string | null;
}

/**
 * The weekly dates of a new series, with recess week already skipped.
 * @param firstDate - The first class (its weekday repeats).
 * @param weeks - How many weeks (14 = a whole semester including recess week).
 */
export function teachingDates(firstDate: string, weeks: number): ReviewDate[] {
  const result: ReviewDate[] = [];
  for (let week = 1; week <= weeks; week += 1) {
    const recess = weeks === TERM_WEEKS && week === RECESS_WEEK;
    result.push({
      date: addDays(firstDate, (week - 1) * 7), week, skipped: recess, reason: recess ? 'Recess week' : null,
    });
  }
  return result;
}

/** The series to send, from the form and the reviewed dates. */
export function buildSeries(a: FixedAnswers, review: readonly ReviewDate[]): NewSeries {
  const task = buildFixedTask(a);
  return {
    name: task.name,
    startTime: task.startTime,
    endTime: task.endTime,
    demand: task.demand,
    importance: task.importance,
    urgency: task.urgency,
    commitment: task.commitment,
    firstDate: review[0].date,
    lastDate: review[review.length - 1].date,
    skipDates: review.filter((d) => d.skipped).map((d) => d.date),
  };
}

/** How many classes and skipped dates, in words, e.g. "12 classes. 1 date skipped." */
export function reviewSummary(review: readonly ReviewDate[]): string {
  const skipped = review.filter((d) => d.skipped).length;
  const on = review.length - skipped;
  const classes = `${on} ${on === 1 ? 'class' : 'classes'}.`;
  return skipped ? `${classes} ${skipped} ${skipped === 1 ? 'date' : 'dates'} skipped.` : classes;
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** The weekday of a YYYY-MM-DD date, e.g. "Monday". */
export function weekdayName(iso: string): string {
  return WEEKDAY_NAMES[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}
