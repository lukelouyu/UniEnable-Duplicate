// Track F: the focus timer state machine. Pure: every step takes "now" in milliseconds.
import { describe, expect, it } from '@jest/globals';
import {
  isStale, pause, remainingMs, resume, roundsForDay, skipBreak, start, startFocus, tick, type FocusState,
} from '../../src/focus/focusTimer';
import { rounds as plannerRounds } from '../../src/scheduler';
import type { Activity, PlanRound } from '../../src/types';

const DAY = '2026-12-18';
/** 09:00 Singapore time on DAY, in ms. */
const T0 = Date.parse(`${DAY}T09:00:00+08:00`);
const MIN = 60_000;

function round(i: number, fields: Partial<PlanRound> = {}): PlanRound {
  const startMin = 9 * 60 + i * 30;
  const start = `${String(Math.floor(startMin / 60)).padStart(2, '0')}:${String(startMin % 60).padStart(2, '0')}`;
  return { id: 'essay', name: 'Essay', start, minutes: 25, breakMinutes: (i + 1) % 4 === 0 ? 15 : 5, ...fields };
}

const FOUR = [round(0), round(1), round(2), round(3)];

function task(fields: Partial<Activity>): Activity {
  return {
    id: 't', name: 'Task', date: DAY, startTime: '08:00', endTime: '22:00', demand: 'LOW', importance: null,
    urgency: null, commitment: null, completed: false, priorityScore: null, ...fields,
  };
}

describe('rounds', () => {
  it('T-FOC-01 match the planner: 25-minute rounds, 5-minute breaks, 15 after every fourth', () => {
    const tasks = [
      task({ id: 'a', name: 'Essay', durationMin: 100, plannedStart: '09:00', plannedEnd: '11:15' }),
      task({ id: 'b', name: 'Read', durationMin: 40, plannedStart: '13:00', plannedEnd: '13:45' }),
      task({ id: 'c', name: 'Class', startTime: '11:30', endTime: '12:30' }), // set time: no rounds
      task({ id: 'd', name: 'Not planned', durationMin: 30 }), // no adopted plan: no rounds
    ];
    const got = roundsForDay(tasks);
    expect(got.map((r) => [r.id, r.start, r.minutes, r.breakMinutes])).toEqual([
      ['a', '09:00', 25, 5], ['a', '09:30', 25, 5], ['a', '10:00', 25, 5], ['a', '10:30', 25, 15],
      ['b', '13:00', 25, 5], ['b', '13:30', 15, 5],
    ]);
    // The same split the planner (scheduler.ts) makes for those slots.
    const slots = [
      { task: { id: 'a', name: 'Essay', start: 0, end: 0, fixed: false, duration: 100 }, start: 540, end: 0 },
      { task: { id: 'b', name: 'Read', start: 0, end: 0, fixed: false, duration: 40 }, start: 780, end: 0 },
    ];
    expect(plannerRounds(slots).map((r) => [r.len, r.pause])).toEqual(got.map((r) => [r.minutes, r.breakMinutes]));
  });
});

describe('focus timer', () => {
  it('T-FOC-10 starts idle on the first round; nothing runs until the student starts it', () => {
    const s = startFocus(FOUR, DAY);
    expect(s).toMatchObject({ status: 'idle', index: 0 });
    expect(tick(s, T0 + 60 * MIN)).toBe(s);
  });

  it('T-FOC-11 a round runs for its length, then the break starts', () => {
    let s: FocusState = start(startFocus(FOUR, DAY), T0);
    expect(s.status).toBe('running');
    expect(remainingMs(s, T0 + 10 * MIN)).toBe(15 * MIN);
    s = tick(s, T0 + 25 * MIN);
    expect(s).toMatchObject({ status: 'on-break', index: 0 });
    expect(remainingMs(s, T0 + 25 * MIN)).toBe(5 * MIN);
  });

  it('T-FOC-12 the next round never starts by itself after a break', () => {
    let s: FocusState = tick(start(startFocus(FOUR, DAY), T0), T0 + 25 * MIN);
    s = tick(s, T0 + 31 * MIN); // the break is over
    expect(s).toMatchObject({ status: 'idle', index: 1, breakOver: true });
    expect(tick(s, T0 + 90 * MIN)).toBe(s);
  });

  it('T-FOC-13 the long break comes after the fourth round', () => {
    let s: FocusState = startFocus(FOUR, DAY);
    let now = T0;
    for (let i = 0; i < 3; i += 1) {
      s = tick(start(s, now), now + 25 * MIN);
      now += 30 * MIN;
      s = tick(s, now);
    }
    s = tick(start(s, now), now + 25 * MIN);
    expect(s).toMatchObject({ status: 'on-break', index: 3 });
    expect(remainingMs(s, now + 25 * MIN)).toBe(15 * MIN);
    expect(tick(s, now + 40 * MIN).status).toBe('finished');
  });

  it('T-FOC-14 a break can be skipped; the next round still waits for Start', () => {
    const s = skipBreak(tick(start(startFocus(FOUR, DAY), T0), T0 + 25 * MIN));
    expect(s).toMatchObject({ status: 'idle', index: 1 });
  });

  it('T-FOC-15 pause keeps the time left; resume carries on from there', () => {
    let s: FocusState = start(startFocus(FOUR, DAY), T0);
    s = pause(s, T0 + 10 * MIN);
    expect(s.status).toBe('paused');
    expect(remainingMs(s, T0 + 20 * MIN)).toBe(15 * MIN); // time stands still while paused
    expect(tick(s, T0 + 60 * MIN)).toBe(s);
    s = resume(s, T0 + 12 * MIN);
    expect(s.status).toBe('running');
    expect(remainingMs(s, T0 + 12 * MIN)).toBe(15 * MIN);
  });

  it('T-FOC-16 stale-time guard: a round whose planned time has gone needs a fresh plan', () => {
    const s = startFocus(FOUR, DAY);
    expect(isStale(s, T0 + 20 * MIN)).toBe(false); // late, but inside the round's time
    expect(isStale(s, T0 + 31 * MIN)).toBe(true); // past the round and its break
    expect(start(s, T0 + 31 * MIN)).toMatchObject({ status: 'idle', stale: true });

    let p: FocusState = pause(start(s, T0), T0 + 5 * MIN);
    p = resume(p, T0 + 45 * MIN); // the interruption ran past the plan
    expect(p).toMatchObject({ status: 'paused', stale: true });
  });

  it('T-FOC-17 the last round ends the cycle', () => {
    let s: FocusState = startFocus([round(0)], DAY);
    s = tick(start(s, T0), T0 + 25 * MIN);
    expect(s.status).toBe('on-break');
    expect(tick(s, T0 + 30 * MIN).status).toBe('finished');
  });

  it('T-FOC-18 no rounds: finished at once', () => {
    expect(startFocus([], DAY).status).toBe('finished');
  });
});
