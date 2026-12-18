// Shared logic behind DateField and TimeField: what a value looks like, what a screen reader says,
// sensible defaults so a time is never blank, and the last time used (WCAG 2.2 SC 3.3.7).
// Times are 24-hour "HH:MM" to match university timetables; dates are "YYYY-MM-DD".

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

const two = (n: number): string => String(n).padStart(2, '0');

/** A YYYY-MM-DD string as a local Date at midnight (what the native picker wants). */
export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** A local Date as YYYY-MM-DD. */
export function dateToIso(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** "HH:MM" on a given day as a local Date (what the native time picker wants). */
export function timeToDate(time: string, base = new Date(2000, 0, 1)): Date {
  const [h, m] = time.split(':').map(Number);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m);
}

/** A local Date's time as "HH:MM". */
export function dateToTime(date: Date): string {
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** Shown on the date button: "Fri 18 Dec 2026". */
export function dateShort(iso: string): string {
  const d = isoToDate(iso);
  return `${WEEKDAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

/** Read out for a date: "Friday 18 December 2026". */
export function dateSpoken(iso: string): string {
  const d = isoToDate(iso);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** The 12-hour reading of a 24-hour time: "14:00" → "2:00 PM", "00:30" → "12:30 AM". */
export function time12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${two(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Shown on the time button: "14:00 (2:00 PM)". */
export function timeShort(time: string): string {
  return `${time} (${time12(time)})`;
}

/** Read out for a time, with no colons: "2 PM", "2 30 PM", "12 noon", "12 midnight". */
export function timeSpoken(time: string): string {
  const [h, m] = time.split(':').map(Number);
  if (m === 0 && h === 12) return '12 noon';
  if (m === 0 && h === 0) return '12 midnight';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${m ? ` ${two(m)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Adds minutes to "HH:MM", stopping at 23:59 so a time never wraps into the next day. */
export function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, Math.max(0, h * 60 + m + minutes));
  return `${two(Math.floor(total / 60))}:${two(total % 60)}`;
}

/** The next top of the hour after `now`, e.g. 10:34 → "11:00". Late at night it stays at 23:00. */
export function nextTopOfHour(now: Date = new Date()): string {
  return `${two(Math.min(23, now.getHours() + 1))}:00`;
}

/** Minutes from a to b ("HH:MM"). */
export function minutesBetween(a: string, b: string): number {
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  return bh * 60 + bm - (ah * 60 + am);
}

/**
 * A plain-words problem with an end time, or null. Shown as soon as the time changes, with a fix.
 * @returns The message, or null when the end is after the start.
 */
export function endTimeProblem(start: string, end: string): string | null {
  if (minutesBetween(start, end) > 0) return null;
  return `The end time must be after the start time (${timeSpoken(start)}).`;
}

/** The last start/end a student picked in this session (SC 3.3.7: no typing the same thing twice). */
let lastTimes: { start: string; end: string } | null = null;

/** Remembers the times of a class that was just saved. */
export function rememberTimes(start: string, end: string): void {
  lastTimes = { start, end };
}

/** The times last saved this session, or null. */
export function previousTimes(): { start: string; end: string } | null {
  return lastTimes;
}

/** Test helper: forgets the remembered times. */
export function forgetTimes(): void {
  lastTimes = null;
}

/** First start/end for a new class: the last ones used, else the next hour for an hour. */
export function defaultTimes(now: Date = new Date()): { start: string; end: string } {
  if (lastTimes) return lastTimes;
  const start = nextTopOfHour(now);
  return { start, end: addMinutes(start, 60) };
}
