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

/** The next quarter hour after `now`, e.g. 10:34 → "10:45", 10:50 → "11:00". Stops at 23:00. */
export function nextQuarterHour(now: Date = new Date()): string {
  const total = Math.min(23 * 60, (Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) + 1) * 15);
  return `${two(Math.floor(total / 60))}:${two(total % 60)}`;
}

/** True for a real 24-hour "HH:MM". */
export function isTime(time: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  return m !== null && Number(m[1]) < 24 && Number(m[2]) < 60;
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
  // A half-typed time has its own message in its field; only compare two real times.
  if (!isTime(start) || !isTime(end) || minutesBetween(start, end) > 0) return null;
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
  const start = nextQuarterHour(now);
  return { start, end: addMinutes(start, 60) };
}

// ---- Typed entry: parts, parsing and plain-words problems (docs/v0.2.0_DATETIME_PICKER.md §4) ----

/** A date as the three fields show it. Strings, because a field can be half-typed. */
export interface DateParts { day: string; month: string; year: string }

/** A time as the two fields show it. */
export interface TimeParts { hour: string; minute: string }

/** A problem to show under a field, with an optional one-tap fix. */
export interface FieldProblem<T> { text: string; fix?: { label: string; value: T } }

/** The spoken month name, 1 → "January". */
export function monthName(month: number): string {
  return MONTHS[month - 1] ?? '';
}

/** Days in a month, leap years included. */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** "12", "Dec", "december" → 12; anything else → null. */
export function monthFromText(text: string): number | null {
  const t = text.trim().toLowerCase();
  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t);
    return n >= 1 && n <= 12 ? n : null;
  }
  if (t.length < 3) return null;
  const i = MONTHS.findIndex((m) => m.toLowerCase().startsWith(t.slice(0, 3)) && m.toLowerCase().startsWith(t));
  return i >= 0 ? i + 1 : null;
}

/** "2026-12-18" → its three fields. */
export function splitDate(iso: string): DateParts {
  const [year = '', month = '', day = ''] = iso.split('-');
  return { day, month, year };
}

/** "14:00" → its two fields. */
export function splitTime(time: string): TimeParts {
  const [hour = '', minute = ''] = time.split(':');
  return { hour, minute };
}

/**
 * A whole date typed or pasted into one field: 18012026, 18/12/2026, 18-12-2026, 18 Dec 2026,
 * 2026-12-18. Day comes first unless the first number has 4 digits.
 * @returns The three fields, or null when it doesn't look like a date.
 */
export function parseDateText(text: string): DateParts | null {
  const t = text.trim();
  if (/^\d{8}$/.test(t)) return { day: t.slice(0, 2), month: t.slice(2, 4), year: t.slice(4) };
  const bits = t.split(/[\s/.,-]+/).filter(Boolean);
  if (bits.length !== 3) return null;
  const [a, b, c] = bits;
  const parts = /^\d{4}$/.test(a) ? { year: a, month: b, day: c } : { day: a, month: b, year: c };
  const month = monthFromText(parts.month);
  if (!/^\d{1,2}$/.test(parts.day) || !/^\d{4}$/.test(parts.year) || month === null) return null;
  return { day: two(Number(parts.day)), month: two(month), year: parts.year };
}

/**
 * A whole time typed or pasted: 14:00, 1400, 930, 2pm, 2:30 pm, 12am.
 * @returns "HH:MM", or null when it isn't a real time.
 */
export function parseTimeText(text: string): string | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, '');
  const m = /^(\d{1,2})(?::?(\d{2}))?(am|pm)?$/.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] === undefined ? 0 : Number(m[2]);
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === 'pm' ? 12 : 0);
  }
  if (h > 23 || min > 59) return null;
  return `${two(h)}:${two(min)}`;
}

function ordinal(n: number): string {
  const end = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${end}`;
}

/**
 * Checks the three date fields.
 * @param min - Earliest allowed date (YYYY-MM-DD), if any.
 * @returns The date as YYYY-MM-DD, or a plain-words problem with a fix where there is an obvious one.
 */
export function checkDateParts(parts: DateParts, min?: string): { iso: string } | { problem: FieldProblem<string> } {
  const day = /^\d{1,2}$/.test(parts.day.trim()) ? Number(parts.day) : NaN;
  const month = monthFromText(parts.month);
  const year = /^\d{4}$/.test(parts.year.trim()) ? Number(parts.year) : NaN;
  if (Number.isNaN(year) || year < 2000 || year > 2100) {
    return { problem: { text: 'Enter the year as 4 digits, like 2027.' } };
  }
  if (month === null) return { problem: { text: 'Enter the month as a number from 1 to 12, or a name like Dec.' } };
  if (Number.isNaN(day) || day < 1 || day > 31) return { problem: { text: 'Enter a day from 1 to 31.' } };
  const last = daysInMonth(year, month);
  if (day > last) {
    const fix = `${year}-${two(month)}-${two(last)}`;
    return { problem: {
      text: `${monthName(month)} ${year} has no ${ordinal(day)}. Did you mean ${last} ${monthName(month)}?`,
      fix: { label: `Use ${last} ${monthName(month)}`, value: fix },
    } };
  }
  const iso = `${year}-${two(month)}-${two(day)}`;
  if (min && iso < min) {
    return { problem: { text: `That date has passed. Pick ${dateSpoken(min)} or later.`, fix: { label: 'Use today', value: min } } };
  }
  return { iso };
}

/** Checks the two time fields. Returns "HH:MM" or a plain-words problem. */
export function checkTimeParts(parts: TimeParts): { time: string } | { problem: FieldProblem<string> } {
  const h = /^\d{1,2}$/.test(parts.hour.trim()) ? Number(parts.hour) : NaN;
  const m = /^\d{1,2}$/.test(parts.minute.trim()) ? Number(parts.minute) : NaN;
  if (Number.isNaN(h) || h > 23) return { problem: { text: 'Enter the hour from 0 to 23. This is 24-hour time, so 2 PM is 14.' } };
  if (Number.isNaN(m) || m > 59) return { problem: { text: 'Enter the minutes from 0 to 59.' } };
  return { time: `${two(h)}:${two(m)}` };
}

/** Moves a date by one day, month or year. A month or year step keeps the day if it can (31 Jan + 1 month = 28/29 Feb). */
export function stepDate(iso: string, field: keyof DateParts, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (field === 'day') return dateToIso(new Date(y, m - 1, d + delta));
  const total = field === 'month' ? (y * 12 + (m - 1) + delta) : ((y + delta) * 12 + (m - 1));
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${two(nm)}-${two(Math.min(d, daysInMonth(ny, nm)))}`;
}

/** Moves a time by an hour or by 5 minutes, round the clock. The minutes are never rounded. */
export function stepTime(time: string, field: keyof TimeParts, delta: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m + delta * (field === 'hour' ? 60 : 5)) % 1440) + 1440) % 1440;
  return `${two(Math.floor(total / 60))}:${two(total % 60)}`;
}
