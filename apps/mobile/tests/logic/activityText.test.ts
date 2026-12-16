// M1b-FR07, decision D4: the grey detail line. Partitions: flexible/fixed, score/null,
// planned/not planned, done/not done, one day/many days.
import { describe, expect, it } from '@jest/globals';
import { describeActivity } from '../../src/activityText';
import { fixedTask, flexibleTask, TODAY } from '../fixtures/taskBuilder';

const oneDay = { today: TODAY, showDay: false };
const manyDays = { today: TODAY, showDay: true };

describe('describeActivity', () => {
  it('T-TXT-01 flexible, scored, not planned', () => {
    const task = flexibleTask({
      urgency: 5, importance: 5, commitment: 4, durationMin: 120, startTime: '08:00', endTime: '18:00',
    });
    expect(describeActivity(task, oneDay)).toBe('Priority 225 · 120 min · Between 08:00 and 18:00');
  });

  it('T-TXT-02 flexible and planned: the plan and the window use different words', () => {
    const task = flexibleTask({
      priorityScore: 96, durationMin: 50, startTime: '08:00', endTime: '12:00', plannedStart: '08:05', plannedEnd: '08:55',
    });
    expect(describeActivity(task, oneDay)).toBe('Priority 96 · 50 min · Planned 08:05 – 08:55 · Between 08:00 and 12:00');
  });

  it('T-TXT-03 null priorityScore reads "No priority yet", never "Priority null" or 0', () => {
    const task = flexibleTask({
      importance: null, urgency: null, commitment: null, durationMin: 10,
    });
    expect(task.priorityScore).toBeNull();
    expect(describeActivity(task, oneDay)).toBe('No priority yet · 10 min · Between 09:00 and 17:00');
  });

  it('T-TXT-04 only one planned time (not a valid pair) is not shown', () => {
    const task = flexibleTask({ plannedStart: '08:05' });
    expect(describeActivity(task, oneDay)).not.toContain('Planned');
  });

  it('T-TXT-05 fixed event: its set times and "Fixed"', () => {
    expect(describeActivity(fixedTask(), oneDay)).toBe('10:00 – 11:00 · Set time');
  });

  it('T-TXT-06 done adds the word "Done" (not colour only)', () => {
    expect(describeActivity(fixedTask({ completed: true }), oneDay)).toBe('10:00 – 11:00 · Set time · Done');
    expect(describeActivity(flexibleTask({ completed: true }), oneDay)).toMatch(/ · Done$/);
  });

  it.each([
    [TODAY, 'Today'],
    ['2026-12-17', 'Tomorrow'],
    ['2026-12-22', 'Tue 22 Dec'],
  ])('T-TXT-07 many days: starts with the day (%s → %s)', (date, label) => {
    expect(describeActivity(fixedTask({ date }), manyDays)).toBe(`${label} · 10:00 – 11:00 · Set time`);
  });
});
