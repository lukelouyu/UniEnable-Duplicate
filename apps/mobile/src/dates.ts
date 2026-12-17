// Calendar dates as the API writes them: 'YYYY-MM-DD' strings, in Singapore time.
// Date maths is done in UTC on purpose, so a daylight-saving change can't skip or repeat a day.

/** The date ranges the Today screen offers (its chips). */
export type DateRangeId = 'today' | 'tomorrow' | 'week';

/** An inclusive range of dates, like the API's `from` and `to`. */
export interface DateRange {
  from: string;
  to: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

// Singapore stays at UTC+8 year-round. Shift only instants, never API date strings.
function campusTimestamp(now: Date): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString();
}

/** The campus clock in HH:mm, for comparing with activity times. */
export function campusTime(now: Date): string {
  return campusTimestamp(now).slice(11, 16);
}

/**
 * The campus calendar date, regardless of the phone's time zone.
 * @param now - The moment to read (defaults to now).
 * @returns The date as 'YYYY-MM-DD'.
 */
export function toIsoDate(now: Date = new Date()): string {
  return campusTimestamp(now).slice(0, 10);
}

/**
 * Turns 'YYYY-MM-DD' into a UTC midnight Date (only used for counting days).
 * @param iso - A date like '2026-12-16'.
 * @returns The Date.
 * @throws Error if the text isn't a real date.
 */
function parseIso(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const date = match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
  if (!date || date.toISOString().slice(0, 10) !== iso) {
    throw new Error(`Not a real YYYY-MM-DD date: ${iso}`);
  }
  return date;
}

/**
 * Adds whole days to a date, across month and year ends.
 * @param iso - A date like '2026-12-31'.
 * @param days - How many days to add (may be negative).
 * @returns The new date, e.g. '2027-01-01'.
 */
export function addDays(iso: string, days: number): string {
  const date = parseIso(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * The dates a chip covers, both ends included. 7 days = today and the next 6 days.
 * @param range - The chip.
 * @param today - Today's date.
 * @returns The range.
 */
export function rangeFor(range: DateRangeId, today: string): DateRange {
  if (range === 'tomorrow') {
    const tomorrow = addDays(today, 1);
    return { from: tomorrow, to: tomorrow };
  }
  return { from: today, to: range === 'week' ? addDays(today, 6) : today };
}

/**
 * A short, friendly name for a day: 'Today', 'Tomorrow', or e.g. 'Fri 18 Dec'.
 * @param iso - The day.
 * @param today - Today's date.
 * @returns The name.
 */
export function dayLabel(iso: string, today: string): string {
  if (iso === today) return 'Today';
  if (iso === addDays(today, 1)) return 'Tomorrow';
  const date = parseIso(iso);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}
