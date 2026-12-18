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

/** The most weekly sessions one series may have (the server's limit). */
export const MAX_WEEKS = 60;

/** How long a weekly event repeats. */
export type RepeatLength =
  | { id: 'weeks'; label: string }
  | { id: 'until'; label: string }
  | { id: 'semester'; weeks: number; label: string; skipRecess: boolean };

/** Custom (the default): any weekly event, for a number of weeks (typed or − / +) or until a date. */
export const DEFAULT_WEEKS = 8;

export const CUSTOM_LENGTHS: readonly RepeatLength[] = [
  { id: 'weeks', label: 'Number of weeks' },
  { id: 'until', label: 'Until a date' },
];

/** School semester: a 14-week term with recess in week 7. */
export const SEMESTER_LENGTHS: readonly RepeatLength[] = [
  { id: 'semester', weeks: TERM_WEEKS, label: 'Whole semester (13 teaching weeks)', skipRecess: true },
  { id: 'semester', weeks: 6, label: 'First half (6 weeks)', skipRecess: false },
  { id: 'semester', weeks: 7, label: 'Second half (7 weeks)', skipRecess: false },
];

/** Every choice, for looking one up by key. */
export const REPEAT_LENGTHS: readonly RepeatLength[] = [...CUSTOM_LENGTHS, ...SEMESTER_LENGTHS];

/** A stable key for a REPEAT_LENGTHS choice. */
export function repeatKey(r: RepeatLength): string {
  return r.id === 'semester' ? `semester-${r.weeks}` : r.id;
}

/**
 * How many weekly sessions run from the first date up to and including the last date.
 * @returns At least 1, at most MAX_WEEKS.
 */
export function weeksUntil(firstDate: string, lastDate: string): number {
  const days = Math.round((Date.parse(`${lastDate}T00:00:00Z`) - Date.parse(`${firstDate}T00:00:00Z`)) / 86_400_000);
  return Math.min(MAX_WEEKS, Math.max(1, Math.floor(days / 7) + 1));
}

/** A plain-words problem with an "until" date, or null. */
export function untilProblem(firstDate: string, lastDate: string): string | null {
  if (lastDate < firstDate) return 'The last date must be on or after the first date.';
  const days = (Date.parse(`${lastDate}T00:00:00Z`) - Date.parse(`${firstDate}T00:00:00Z`)) / 86_400_000;
  if (Math.floor(days / 7) + 1 > MAX_WEEKS) return `That is more than ${MAX_WEEKS} weeks. Pick an earlier last date.`;
  return null;
}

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
 * The weekly dates of a new series.
 * @param firstDate - The first session (its weekday repeats).
 * @param weeks - How many weeks.
 * @param skipRecess - True for the university-semester shortcut: week 7 starts skipped as recess.
 */
export function teachingDates(firstDate: string, weeks: number, skipRecess = false): ReviewDate[] {
  const result: ReviewDate[] = [];
  for (let week = 1; week <= weeks; week += 1) {
    const recess = skipRecess && week === RECESS_WEEK;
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
