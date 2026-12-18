// Shared date/time logic: readable values, spoken values with no colons, defaults and memory.
import { afterEach, describe, expect, it } from '@jest/globals';
import {
  addMinutes, checkDateParts, checkTimeParts, dateShort, dateSpoken, defaultTimes, endTimeProblem, forgetTimes,
  monthFromText, nextQuarterHour, parseDateText, parseTimeText, rememberTimes, stepDate, stepTime, time12, timeShort,
  timeSpoken,
} from '../../src/dateTimeInput';

describe('dateTimeInput', () => {
  afterEach(forgetTimes);

  it('shows and speaks dates in words', () => {
    expect(dateShort('2026-12-18')).toBe('Fri 18 Dec 2026');
    expect(dateSpoken('2026-12-18')).toBe('Friday 18 December 2026');
  });

  it('shows 24-hour time with a 12-hour hint', () => {
    expect(timeShort('14:00')).toBe('14:00 (2:00 PM)');
    expect(time12('00:30')).toBe('12:30 AM');
  });

  it('speaks times with no colon', () => {
    expect(timeSpoken('14:00')).toBe('2 PM');
    expect(timeSpoken('09:30')).toBe('9 30 AM');
    expect(timeSpoken('12:00')).toBe('12 noon');
    expect(timeSpoken('00:00')).toBe('12 midnight');
  });

  it('never wraps past midnight', () => {
    expect(addMinutes('23:30', 60)).toBe('23:59');
    expect(nextQuarterHour(new Date(2026, 0, 1, 23, 10))).toBe('23:00');
  });

  it('defaults to the next hour, then to the last times used', () => {
    expect(defaultTimes(new Date(2026, 0, 1, 10, 34))).toEqual({ start: '10:45', end: '11:45' });
    rememberTimes('14:00', '16:00');
    expect(defaultTimes(new Date(2026, 0, 1, 10, 34))).toEqual({ start: '14:00', end: '16:00' });
  });

  it('explains an end time that is not after the start', () => {
    expect(endTimeProblem('14:00', '16:00')).toBeNull();
    expect(endTimeProblem('14:00', '13:00')).toBe('The end time must be after the start time (2 PM).');
  });

  it('parses typed and pasted dates', () => {
    const dec18 = { day: '18', month: '12', year: '2026' };
    expect(parseDateText('18122026')).toEqual(dec18);
    expect(parseDateText('18/12/2026')).toEqual(dec18);
    expect(parseDateText('18 Dec 2026')).toEqual(dec18);
    expect(parseDateText('2026-12-18')).toEqual(dec18);
    expect(parseDateText('tomorrow')).toBeNull();
  });

  it('reads a month as a number or a name', () => {
    expect(monthFromText('12')).toBe(12);
    expect(monthFromText('Dec')).toBe(12);
    expect(monthFromText('december')).toBe(12);
    expect(monthFromText('13')).toBeNull();
  });

  it('parses 2pm, 14:00, 1400 and 930 as times', () => {
    expect(parseTimeText('2pm')).toBe('14:00');
    expect(parseTimeText('14:00')).toBe('14:00');
    expect(parseTimeText('1400')).toBe('14:00');
    expect(parseTimeText('930')).toBe('09:30');
    expect(parseTimeText('12am')).toBe('00:00');
    expect(parseTimeText('25:00')).toBeNull();
  });

  it('explains a day the month does not have, with a fix', () => {
    const result = checkDateParts({ day: '31', month: '02', year: '2027' });
    expect(result).toEqual({ problem: {
      text: 'February 2027 has no 31st. Did you mean 28 February?',
      fix: { label: 'Use 28 February', value: '2027-02-28' },
    } });
    expect(checkDateParts({ day: '29', month: '02', year: '2028' })).toEqual({ iso: '2028-02-29' });
  });

  it('refuses a date before the earliest one, with a fix', () => {
    const result = checkDateParts({ day: '17', month: '12', year: '2026' }, '2026-12-18');
    expect(result).toMatchObject({ problem: { fix: { label: 'Use today', value: '2026-12-18' } } });
  });

  it('checks hours and minutes', () => {
    expect(checkTimeParts({ hour: '14', minute: '07' })).toEqual({ time: '14:07' });
    expect(checkTimeParts({ hour: '24', minute: '00' })).toMatchObject({ problem: {} });
  });

  it('steps dates across month and year ends', () => {
    expect(stepDate('2026-12-31', 'day', 1)).toBe('2027-01-01');
    expect(stepDate('2027-01-31', 'month', 1)).toBe('2027-02-28');
    expect(stepDate('2028-02-29', 'year', 1)).toBe('2029-02-28');
    expect(stepDate('2027-01-15', 'month', -1)).toBe('2026-12-15');
  });

  it('steps time by 5 minutes without rounding what was there', () => {
    expect(stepTime('14:07', 'minute', 1)).toBe('14:12');
    expect(stepTime('23:55', 'minute', 1)).toBe('00:00');
    expect(stepTime('00:30', 'hour', -1)).toBe('23:30');
  });
});
