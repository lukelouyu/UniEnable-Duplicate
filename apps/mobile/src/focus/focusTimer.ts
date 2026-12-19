// Track F: the focus timer, as a pure state machine with no UI and nothing saved.
//
// It runs over the rounds Plan my day makes (25-minute focus rounds, a 5-minute break, and a
// 15-minute break after every fourth round), using the planner's own rounds() so the two never
// drift apart. States: idle → running ⇄ paused → on-break → idle (next round) … → finished.
// The next round never starts by itself: after a break the timer waits in idle for Start.
//
// Every step takes `now` (milliseconds) and returns a new state; the screen ticks it.
// Stale-time guard: once a round's planned window (its time plus its break) has passed, it can't
// be started or resumed; the student is asked to make a fresh plan instead.
import { minute, rounds as plannerRounds, time } from '../scheduler';
import type { Activity, PlanRound } from '../types';

interface Base {
  rounds: readonly PlanRound[];
  /** YYYY-MM-DD the rounds are planned on (Singapore time). */
  date: string;
}

/** Waiting for the student to start round `index`. */
export interface Idle extends Base {
  status: 'idle';
  index: number;
  /** True right after a break ended, so the screen can say so. */
  breakOver?: boolean;
  /** True when Start was refused because the round's planned time has passed. */
  stale?: boolean;
}
export interface Running extends Base { status: 'running'; index: number; endsAt: number }
export interface Paused extends Base { status: 'paused'; index: number; leftMs: number; stale?: boolean }
/** The break after round `index`. */
export interface OnBreak extends Base { status: 'on-break'; index: number; endsAt: number }
export interface Finished extends Base { status: 'finished' }

export type FocusState = Idle | Running | Paused | OnBreak | Finished;

const MIN = 60_000;

/**
 * The focus rounds for a day's adopted plan: each flexible task with planned times and a length,
 * split exactly as the planner splits it (long break after every fourth full round of the day).
 * @param tasks - The day's tasks.
 * @returns The rounds, in time order.
 */
export function roundsForDay(tasks: readonly Activity[]): PlanRound[] {
  const slots = tasks
    .filter((t) => t.plannedStart !== undefined && t.durationMin !== undefined && !t.completed)
    .map((t) => ({
      task: { id: t.id, name: t.name, start: 0, end: 0, fixed: false, duration: t.durationMin },
      start: minute(t.plannedStart as string),
      end: minute(t.plannedEnd as string),
    }));
  return plannerRounds(slots).map((r) => ({
    id: r.task.id, name: r.task.name, start: time(r.start), minutes: r.len, breakMinutes: r.pause,
  }));
}

/** When round `index` was planned to start, in ms. */
function plannedAt(state: Base, index: number): number {
  return Date.parse(`${state.date}T${state.rounds[index].start}:00+08:00`);
}

/**
 * A new session, waiting on the first round.
 * @param rounds - The plan's rounds.
 * @param date - The day they are planned on.
 * @returns The idle (or, with no rounds, finished) state.
 */
export function startFocus(rounds: readonly PlanRound[], date: string): FocusState {
  return rounds.length ? { status: 'idle', rounds, date, index: 0 } : { status: 'finished', rounds, date };
}

/**
 * Whether the current round's planned window (round + break) has passed.
 * @param state - Any state with a current round.
 * @param now - Now, in ms.
 * @returns True when a fresh plan is needed.
 */
export function isStale(state: FocusState, now: number): boolean {
  if (state.status === 'finished') return false;
  const r = state.rounds[state.index];
  return now > plannedAt(state, state.index) + (r.minutes + r.breakMinutes) * MIN;
}

/** Starts the waiting round (refused, marked stale, if its planned time has gone). */
export function start(state: FocusState, now: number): FocusState {
  if (state.status !== 'idle') return state;
  if (isStale(state, now)) return { ...state, stale: true, breakOver: false };
  return {
    status: 'running', rounds: state.rounds, date: state.date, index: state.index,
    endsAt: now + state.rounds[state.index].minutes * MIN,
  };
}

/** Pauses a running round, keeping the time left. */
export function pause(state: FocusState, now: number): FocusState {
  if (state.status !== 'running') return state;
  return { status: 'paused', rounds: state.rounds, date: state.date, index: state.index, leftMs: Math.max(0, state.endsAt - now) };
}

/** Resumes a paused round (refused, marked stale, if its planned time has gone). */
export function resume(state: FocusState, now: number): FocusState {
  if (state.status !== 'paused') return state;
  if (isStale(state, now)) return { ...state, stale: true };
  return { status: 'running', rounds: state.rounds, date: state.date, index: state.index, endsAt: now + state.leftMs };
}

/** Ends the break now. The next round still waits for Start. */
export function skipBreak(state: FocusState): FocusState {
  if (state.status !== 'on-break') return state;
  return afterBreak(state);
}

function afterBreak(state: OnBreak): FocusState {
  const next = state.index + 1;
  if (next >= state.rounds.length) return { status: 'finished', rounds: state.rounds, date: state.date };
  return { status: 'idle', rounds: state.rounds, date: state.date, index: next, breakOver: true };
}

/**
 * Moves time on: a round that ran out becomes its break; a break that ran out waits for the next
 * round (or finishes after the last). Other states are returned unchanged (the same object).
 */
export function tick(state: FocusState, now: number): FocusState {
  if (state.status === 'running' && now >= state.endsAt) {
    const r = state.rounds[state.index];
    return {
      status: 'on-break', rounds: state.rounds, date: state.date, index: state.index, endsAt: state.endsAt + r.breakMinutes * MIN,
    };
  }
  if (state.status === 'on-break' && now >= state.endsAt) return afterBreak(state);
  return state;
}

/** The time left in the running round, paused round or break, in ms (0 otherwise). */
export function remainingMs(state: FocusState, now: number): number {
  if (state.status === 'running' || state.status === 'on-break') return Math.max(0, state.endsAt - now);
  if (state.status === 'paused') return state.leftMs;
  return 0;
}

/**
 * Time left in plain words, for the screen and for screen readers.
 * @param ms - Milliseconds.
 * @returns E.g. "12 minutes 5 seconds", "1 minute", "40 seconds".
 */
export function timeLeftWords(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  const parts = [];
  if (m) parts.push(`${m} ${m === 1 ? 'minute' : 'minutes'}`);
  if (s || !m) parts.push(`${s} ${s === 1 ? 'second' : 'seconds'}`);
  return parts.join(' ');
}

/** "mm:ss" for the big clock. */
export function clock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
