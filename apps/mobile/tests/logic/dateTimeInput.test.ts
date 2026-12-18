// Shared date/time logic: readable values, spoken values with no colons, defaults and memory.
import { afterEach, describe, expect, it } from '@jest/globals';
import {
  addMinutes, dateShort, dateSpoken, defaultTimes, endTimeProblem, forgetTimes, nextTopOfHour, rememberTimes,
  time12, timeShort, timeSpoken,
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
    expect(nextTopOfHour(new Date(2026, 0, 1, 23, 10))).toBe('23:00');
  });

  it('defaults to the next hour, then to the last times used', () => {
    expect(defaultTimes(new Date(2026, 0, 1, 10, 34))).toEqual({ start: '11:00', end: '12:00' });
    rememberTimes('14:00', '16:00');
    expect(defaultTimes(new Date(2026, 0, 1, 10, 34))).toEqual({ start: '14:00', end: '16:00' });
  });

  it('explains an end time that is not after the start', () => {
    expect(endTimeProblem('14:00', '16:00')).toBeNull();
    expect(endTimeProblem('14:00', '13:00')).toBe('The end time must be after the start time (2 PM).');
  });
});
