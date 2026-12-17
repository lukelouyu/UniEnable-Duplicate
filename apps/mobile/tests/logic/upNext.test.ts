// Home "Up next today": which task is next, from today's tasks and the time now.
import { describe, expect, it } from '@jest/globals';
import { nextActivity } from '../../src/upNext';
import type { Activity } from '../../src/types';
import { fixedEvent, plannedFlexible } from '../fixtures/activities';

const at = (over: Partial<Activity>): Activity => ({ ...fixedEvent, ...over });

describe('nextActivity', () => {
  it('T-NEXT-01 a fixed event later today is next, with its set times', () => {
    expect(nextActivity([fixedEvent], '07:30')).toEqual({ task: fixedEvent, start: '10:00', end: '11:00' });
  });

  it('T-NEXT-02 done tasks and tasks that have ended are skipped (end must be after now)', () => {
    expect(nextActivity([at({ completed: true })], '07:30')).toBeNull();
    expect(nextActivity([at({ startTime: '07:00', endTime: '07:30' })], '07:30')).toBeNull();
    expect(nextActivity([at({ startTime: '07:00', endTime: '07:31' })], '07:30')?.start).toBe('07:00');
  });

  it('T-NEXT-03 a flexible task with no plan, or only half a plan, has no real time and is skipped', () => {
    const { plannedStart: _s, plannedEnd: _e, ...unplanned } = plannedFlexible;
    expect(nextActivity([unplanned], '07:30')).toBeNull();
    expect(nextActivity([{ ...unplanned, plannedStart: '09:00' }], '07:30')).toBeNull();
  });

  it('T-NEXT-04 a planned flexible task uses its planned times, not its window', () => {
    const next = nextActivity([plannedFlexible], '00:00');
    expect(next).toEqual({ task: plannedFlexible, start: plannedFlexible.plannedStart, end: plannedFlexible.plannedEnd });
  });

  it('T-NEXT-05 the earliest start wins; an empty list gives null', () => {
    const later = at({ id: 'b', name: 'Later', startTime: '14:00', endTime: '15:00' });
    const sooner = at({ id: 'a', name: 'Sooner', startTime: '09:00', endTime: '09:30' });
    expect(nextActivity([later, sooner], '07:30')?.task.name).toBe('Sooner');
    expect(nextActivity([], '07:30')).toBeNull();
  });
});
