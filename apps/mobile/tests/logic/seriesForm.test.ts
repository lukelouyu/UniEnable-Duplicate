// Track B: the rules behind the set-time, flexible and series forms.
import { describe, expect, it } from '@jest/globals';
import {
  buildFixedTask, buildFlexibleTask, buildSeries, dateProblem, lengthProblem, reviewSummary, teachingDates,
  timesProblem, weekdayName,
} from '../../src/seriesForm';

const CLASS = {
  name: '  CS2113 Lecture ', date: '2027-01-11', startTime: '14:00', endTime: '16:00', importance: 3,
};

describe('checks', () => {
  it('dates must be real', () => {
    expect(dateProblem('2027-01-11')).toBeNull();
    expect(dateProblem('2027-02-30')).toMatch(/year-month-day/);
    expect(dateProblem('')).toMatch(/Type a date/);
  });

  it('times must be HH:mm and in order', () => {
    expect(timesProblem('09:00', '10:00')).toBeNull();
    expect(timesProblem('9am', '10:00')).toMatch(/hours:minutes/);
    expect(timesProblem('10:00', '10:00')).toMatch(/after the start/);
  });

  it('flexible work must fit its window', () => {
    expect(lengthProblem({ startTime: '09:00', endTime: '10:00', minutes: 60 })).toBeNull();
    expect(lengthProblem({ startTime: '09:00', endTime: '10:00', minutes: 90 })).toMatch(/longer than the time window/);
  });
});

describe('building what is sent', () => {
  it('a set-time task has no duration and ratings default to 3', () => {
    const task = buildFixedTask(CLASS);
    expect(task).toEqual({
      name: 'CS2113 Lecture', date: '2027-01-11', startTime: '14:00', endTime: '16:00', demand: 'MEDIUM',
      importance: 3, urgency: 3, commitment: 3,
    });
    expect('durationMin' in task).toBe(false);
  });

  it('flexible work has its length', () => {
    expect(buildFlexibleTask({ ...CLASS, minutes: 60 }).durationMin).toBe(60);
  });

  it('weekly dates repeat the first date, with nothing skipped', () => {
    const weeks = teachingDates('2027-01-11', 3);
    expect(weeks.map((w) => w.date)).toEqual(['2027-01-11', '2027-01-18', '2027-01-25']);
    expect(weeks.some((w) => w.skipped)).toBe(false);
  });

  it('the series sends first/last date and the skipped dates', () => {
    const review = teachingDates('2027-01-11', 4).map((w) => (w.week === 3 ? { ...w, skipped: true } : w));
    const series = buildSeries(CLASS, review);
    expect(series.firstDate).toBe('2027-01-11');
    expect(series.lastDate).toBe('2027-02-01');
    expect(series.skipDates).toEqual(['2027-01-25']);
    expect(reviewSummary(review)).toBe('3 classes. 1 date skipped.');
  });

  it('names the weekday', () => {
    expect(weekdayName('2027-01-11')).toBe('Monday');
  });
});
