// The school semester calendar: teaching weeks, recess and university holidays, read from
// data/academicCalendar.json. That file copies the NUS AY2026/2027 academic calendar (its `source`);
// next year, replace the JSON and nothing else changes. No UI here, so it is tested on its own.
import data from './data/academicCalendar.json';
import { addDays } from './dates';
import type { ReviewDate } from './seriesForm';

/** One semester as the calendar gives it. */
export interface Semester {
  id: string;
  name: string;
  /** Teaching weeks 1–13; `start` is that week's Monday. */
  teachingWeeks: { week: number; start: string }[];
  recess: { start: string; end: string };
}

/** The calendar file. */
export interface AcademicCalendar {
  source: string;
  year: string;
  semesters: Semester[];
  holidays: { date: string; name: string }[];
}

/** Which teaching weeks a class runs: all 13, 1–6, or 7–13. */
export type SemesterPart = 'whole' | 'first' | 'second';

export const SEMESTER_PARTS: readonly { id: SemesterPart; label: string }[] = [
  { id: 'whole', label: 'Whole semester (13 weeks)' },
  { id: 'first', label: 'First half (weeks 1–6)' },
  { id: 'second', label: 'Second half (weeks 7–13)' },
];

/** The calendar the app ships with. */
export function academicCalendar(): AcademicCalendar {
  return data as AcademicCalendar;
}

/** Semesters with teaching still to come on or after `today`, soonest first. */
export function upcomingSemesters(today: string, cal: AcademicCalendar = academicCalendar()): Semester[] {
  return cal.semesters.filter((s) => addDays(s.teachingWeeks[s.teachingWeeks.length - 1].start, 6) >= today);
}

/** "Semester 2 (11 Jan – 16 Apr 2027)". */
export function semesterLabel(s: Semester): string {
  const fmt = (iso: string, year: boolean) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC',
  });
  const last = addDays(s.teachingWeeks[s.teachingWeeks.length - 1].start, 4);
  return `${s.name} (${fmt(s.teachingWeeks[0].start, false)} – ${fmt(last, true)})`;
}

/**
 * The weekly dates of a class in a semester, on the weekday of `classDate`.
 * Recess week and university holidays start skipped (with the reason); dates before `today` are left out.
 */
export function semesterDates(
  s: Semester, part: SemesterPart, classDate: string, today: string, cal: AcademicCalendar = academicCalendar(),
): ReviewDate[] {
  const offset = (new Date(`${classDate}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0
  const weeks = s.teachingWeeks.filter((w) => (part === 'first' ? w.week <= 6 : part === 'second' ? w.week >= 7 : true));
  const holiday = new Map(cal.holidays.map((h) => [h.date, h.name]));
  const rows: ReviewDate[] = [];
  for (const w of weeks) {
    if (part === 'whole' && w.week === 7) {
      rows.push({ date: addDays(addDays(s.recess.start, 2), offset), week: 0, skipped: true, reason: 'Recess week' });
    }
    const date = addDays(w.start, offset);
    const name = holiday.get(date);
    rows.push({ date, week: w.week, skipped: !!name, reason: name ?? null });
  }
  const upcoming = rows.filter((r) => r.date >= today);
  while (upcoming.length && upcoming[0].skipped) upcoming.shift();
  return upcoming;
}
