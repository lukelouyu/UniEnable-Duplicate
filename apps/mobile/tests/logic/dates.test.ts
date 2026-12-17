// M1b-FR03, decision D6: date helpers and the range each chip covers (boundary values).
import { describe, expect, it } from '@jest/globals';
import {
  addDays, dayLabel, rangeFor, toIsoDate,
} from '../../src/dates';

describe('dates', () => {
  it('T-DATE-01 gives the Singapore date with zero padding', () => {
    expect(toIsoDate(new Date('2026-01-05T23:59:00+08:00'))).toBe('2026-01-05');
    expect(toIsoDate(new Date('2026-12-16T00:00:00+08:00'))).toBe('2026-12-16');
  });

  it('DEF-003 changes the campus day at 16:00 UTC, including year end', () => {
    expect(toIsoDate(new Date('2027-01-26T15:59:59.999Z'))).toBe('2027-01-26');
    expect(toIsoDate(new Date('2027-01-26T16:00:00Z'))).toBe('2027-01-27');
    expect(toIsoDate(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01');
  });

  it.each([
    ['2026-12-16', 1, '2026-12-17'],
    ['2026-12-31', 1, '2027-01-01'], // year end
    ['2026-02-28', 1, '2026-03-01'], // month end, not a leap year
    ['2028-02-28', 1, '2028-02-29'], // leap year
    ['2026-03-29', 1, '2026-03-30'], // a DST change in Europe: still one day
    ['2026-01-01', -1, '2025-12-31'],
    ['2026-12-16', 0, '2026-12-16'],
  ])('T-DATE-02 addDays(%s, %i) = %s', (from, days, expected) => {
    expect(addDays(from, days)).toBe(expected);
  });

  it.each(['2026-02-30', '2026-13-01', '16-12-2026', '', '2026-1-5'])('T-DATE-03 addDays rejects the bad date %p', (bad) => {
    expect(() => addDays(bad, 1)).toThrow('Not a real YYYY-MM-DD date');
  });

  it('T-DATE-04 rangeFor: today, tomorrow, and 7 days = today to today+6, both ends included', () => {
    expect(rangeFor('today', '2026-12-16')).toEqual({ from: '2026-12-16', to: '2026-12-16' });
    expect(rangeFor('tomorrow', '2026-12-16')).toEqual({ from: '2026-12-17', to: '2026-12-17' });
    expect(rangeFor('week', '2026-12-16')).toEqual({ from: '2026-12-16', to: '2026-12-22' });
  });

  it('T-DATE-05 rangeFor across a year end', () => {
    expect(rangeFor('tomorrow', '2026-12-31')).toEqual({ from: '2027-01-01', to: '2027-01-01' });
    expect(rangeFor('week', '2026-12-28')).toEqual({ from: '2026-12-28', to: '2027-01-03' });
  });

  it.each([
    ['2026-12-16', 'Today'],
    ['2026-12-17', 'Tomorrow'],
    ['2026-12-18', 'Fri 18 Dec'],
    ['2026-12-15', 'Tue 15 Dec'],
    ['2027-01-01', 'Fri 1 Jan'],
  ])('T-DATE-06 dayLabel(%s) with today 2026-12-16 = %s', (iso, label) => {
    expect(dayLabel(iso, '2026-12-16')).toBe(label);
  });
});
