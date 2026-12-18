import { describe, expect, it } from '@jest/globals';
import { academicCalendar, semesterDates, semesterLabel, upcomingSemesters } from '../../src/academicCalendar';

const cal = academicCalendar();
const sem2 = cal.semesters[1];

describe('academic calendar (NUS AY2026/2027)', () => {
  it('has 13 teaching weeks per semester, each starting on a Monday', () => {
    for (const s of cal.semesters) {
      expect(s.teachingWeeks).toHaveLength(13);
      for (const w of s.teachingWeeks) expect(new Date(`${w.start}T00:00:00Z`).getUTCDay()).toBe(1);
    }
  });

  it('offers only semesters with teaching still to come', () => {
    expect(upcomingSemesters('2026-12-18').map((s) => s.id)).toEqual(['2026-s2']);
    expect(upcomingSemesters('2026-08-01').map((s) => s.id)).toEqual(['2026-s1', '2026-s2']);
    expect(upcomingSemesters('2027-05-01')).toEqual([]);
  });

  it('labels a semester with its teaching dates', () => {
    expect(semesterLabel(sem2)).toBe('Semester 2 (11 Jan – 16 Apr 2027)');
  });

  it('a whole-semester Thursday class skips recess and NUS Well-Being Day', () => {
    const rows = semesterDates(sem2, 'whole', '2026-12-17', '2026-12-18');
    expect(rows).toHaveLength(14);
    expect(rows[0]).toEqual({ date: '2027-01-14', week: 1, skipped: false, reason: null });
    expect(rows[6]).toEqual({ date: '2027-02-25', week: 0, skipped: true, reason: 'Recess week' });
    expect(rows[7]).toEqual({ date: '2027-03-04', week: 7, skipped: false, reason: null });
    expect(rows.find((r) => r.date === '2027-03-11')).toMatchObject({ skipped: true, reason: 'NUS Well-Being Day' });
    expect(rows[13].date).toBe('2027-04-15');
  });

  it('a Monday class skips the Chinese New Year holiday', () => {
    const rows = semesterDates(sem2, 'first', '2027-01-11', '2026-12-18');
    expect(rows).toHaveLength(6);
    expect(rows[4]).toMatchObject({ date: '2027-02-08', skipped: true, reason: 'Chinese New Year (observed)' });
  });

  it('the second half is weeks 7–13 with no recess row', () => {
    const rows = semesterDates(sem2, 'second', '2027-01-15', '2026-12-18');
    expect(rows.map((r) => r.week)).toEqual([7, 8, 9, 10, 11, 12, 13]);
    expect(rows.find((r) => r.date === '2027-03-26')).toMatchObject({ skipped: true, reason: 'Good Friday' });
  });

  it('leaves out weeks already past', () => {
    const rows = semesterDates(sem2, 'whole', '2027-01-11', '2027-03-02');
    expect(rows[0]).toMatchObject({ date: '2027-03-08', week: 8 });
  });
});
