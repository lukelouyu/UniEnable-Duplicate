// M1b-FR04–FR06, decisions D1–D3: the API's sort and filter rules, and the Today sections.
import { describe, expect, it } from '@jest/globals';
import {
  inDateRange, isFlexible, sortActivities, todaySections,
} from '../../src/activityOrder';
import { fixedTask, flexibleTask, TODAY } from '../fixtures/taskBuilder';

const names = (items: { name: string }[]) => items.map((a) => a.name);

describe('sortActivities (copies the API)', () => {
  const a = flexibleTask({ name: 'A', priorityScore: 54, startTime: '09:00' });
  const b = flexibleTask({ name: 'B', priorityScore: 225, startTime: '10:00' });
  const c = flexibleTask({ name: 'C', priorityScore: null, startTime: '07:00' });
  const d = flexibleTask({ name: 'D', priorityScore: 54, startTime: '08:00' });
  const e = flexibleTask({
    name: 'E', priorityScore: 54, date: '2026-12-15', startTime: '23:00',
  });

  it('T-ORD-01 priority: highest score first; no score last; ties by date, then start time', () => {
    expect(names(sortActivities([a, b, c, d, e], 'priority'))).toEqual(['B', 'E', 'D', 'A', 'C']);
  });

  it('T-ORD-02 chronological (the default): by date, then start time', () => {
    expect(names(sortActivities([a, b, c, d, e]))).toEqual(['E', 'C', 'D', 'A', 'B']);
  });

  it('T-ORD-03 demand: HIGH, MEDIUM, LOW, ties by date then start', () => {
    const low = flexibleTask({ name: 'low', demand: 'LOW' });
    const high = flexibleTask({ name: 'high', demand: 'HIGH', startTime: '12:00' });
    const high2 = flexibleTask({ name: 'high2', demand: 'HIGH', startTime: '08:00' });
    expect(names(sortActivities([low, high, high2], 'demand'))).toEqual(['high2', 'high', 'low']);
  });

  it('T-ORD-04 does not change the list it was given', () => {
    const input = [a, b];
    sortActivities(input, 'priority');
    expect(names(input)).toEqual(['A', 'B']);
  });

  it('T-ORD-05 the lowest real score (2: urgency 1, importance 1, commitment 1) still beats no score', () => {
    const lowest = flexibleTask({
      name: 'lowest', importance: 1, urgency: 1, commitment: 1, startTime: '23:00',
    });
    expect(lowest.priorityScore).toBe(2);
    expect(names(sortActivities([c, lowest], 'priority'))).toEqual(['lowest', 'C']);
  });
});

describe('inDateRange (inclusive, like ?from=&to=)', () => {
  const days = ['2026-12-15', '2026-12-16', '2026-12-22', '2026-12-23'].map((date) => flexibleTask({ name: date, date }));

  it('T-ORD-06 keeps the first and last day, drops the day before and the day after', () => {
    expect(names(inDateRange(days, '2026-12-16', '2026-12-22'))).toEqual(['2026-12-16', '2026-12-22']);
  });

  it('T-ORD-07 either end may be left out', () => {
    expect(names(inDateRange(days, '2026-12-22'))).toEqual(['2026-12-22', '2026-12-23']);
    expect(names(inDateRange(days, undefined, '2026-12-15'))).toEqual(['2026-12-15']);
    expect(inDateRange(days)).toHaveLength(4);
  });
});

describe('todaySections', () => {
  it('T-ORD-08 flexible = has durationMin; fixed = has none', () => {
    expect(isFlexible(flexibleTask())).toBe(true);
    expect(isFlexible(fixedTask())).toBe(false);
  });

  it('T-ORD-09 empty list: every section empty', () => {
    expect(todaySections([])).toEqual({
      doNext: [], moreToDo: 0, schedule: [], done: [],
    });
  });

  it('T-ORD-10 exactly 3 to do: all in Do next, nothing more (boundary)', () => {
    const tasks = [1, 2, 3].map((n) => flexibleTask({ name: `t${n}`, urgency: n }));
    const s = todaySections(tasks);
    expect(names(s.doNext)).toEqual(['t3', 't2', 't1']);
    expect(s.moreToDo).toBe(0);
  });

  it('T-ORD-11 4 to do: top 3 by priority, 1 more (boundary)', () => {
    const tasks = [1, 2, 3, 4].map((n) => flexibleTask({ name: `t${n}`, urgency: n }));
    const s = todaySections(tasks);
    expect(names(s.doNext)).toEqual(['t4', 't3', 't2']);
    expect(s.moreToDo).toBe(1);
  });

  it('T-ORD-12 done flexible tasks leave Do next for Done; fixed events stay in Schedule, done or not', () => {
    const todo = flexibleTask({ name: 'todo' });
    const finished = flexibleTask({ name: 'finished', completed: true, startTime: '07:00' });
    const finished2 = flexibleTask({ name: 'finished2', completed: true, startTime: '06:00' });
    const lecture = fixedTask({ name: 'lecture', startTime: '14:00' });
    const tutorial = fixedTask({ name: 'tutorial', startTime: '10:00', completed: true });
    const s = todaySections([lecture, finished, todo, tutorial, finished2]);
    expect(names(s.doNext)).toEqual(['todo']);
    expect(names(s.schedule)).toEqual(['tutorial', 'lecture']);
    expect(names(s.done)).toEqual(['finished2', 'finished']);
  });

  it('T-ORD-13 a fixed event with a high score never enters Do next', () => {
    const s = todaySections([fixedTask({ name: 'exam', priorityScore: 250 }), flexibleTask({ name: 'small' })]);
    expect(names(s.doNext)).toEqual(['small']);
    expect(s.schedule[0].date).toBe(TODAY);
  });
});
