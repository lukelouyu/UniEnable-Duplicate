// Fake tasks for tests, in the exact wire shape of the Django API (API.md, core/activities.py to_json).
// Synthetic data only.
import type { Activity, NewActivity } from '../../src/types';

/** Synthetic task ids (UUID format, like the API's). */
export const IDS = {
  tutorial: '00000000-0000-4000-8000-000000000001',
  essay: '00000000-0000-4000-8000-000000000002',
  reading: '00000000-0000-4000-8000-000000000003',
} as const;

/**
 * A fixed event (no durationMin), all ratings set. Optional fields are LEFT OUT, as the API does.
 * priorityScore = 5² × (4 + 3) = 175.
 */
export const fixedEventWire = {
  id: IDS.tutorial,
  name: 'Tutorial preparation',
  date: '2026-12-17',
  startTime: '10:00',
  endTime: '11:00',
  demand: 'MEDIUM',
  importance: 4,
  urgency: 5,
  commitment: 3,
  completed: false,
  priorityScore: 175,
};

/** A flexible task after "Use this plan": has durationMin, Effort, Busy-ness and planned times. */
export const plannedFlexibleWire = {
  id: IDS.essay,
  name: 'Essay draft',
  date: '2026-12-17',
  startTime: '08:00',
  endTime: '18:00',
  demand: 'HIGH',
  importance: 5,
  urgency: 4,
  commitment: 2,
  completed: false,
  durationMin: 50,
  energy: 4,
  sensory: 2,
  plannedStart: '08:00',
  plannedEnd: '08:55', // 50 min of work in two focus rounds + one 5-min break, as plans.ts fixture
  priorityScore: 112,
};

/** A completed task with no ratings: ratings are null (present), priorityScore is null (present). */
export const unratedCompletedWire = {
  id: IDS.reading,
  name: 'Read chapter 3',
  date: '2026-12-18',
  startTime: '09:00',
  endTime: '12:00',
  demand: 'LOW',
  importance: null,
  urgency: null,
  commitment: null,
  completed: true,
  durationMin: 20,
  priorityScore: null,
};

/** The typed versions, as readActivity should give them back. */
export const fixedEvent: Activity = { ...fixedEventWire, demand: 'MEDIUM' };
export const plannedFlexible: Activity = { ...plannedFlexibleWire, demand: 'HIGH' };
export const unratedCompleted: Activity = { ...unratedCompletedWire, demand: 'LOW' };

/** A valid body for POST /api/activities: only the required fields. */
export const minimalNewActivity: NewActivity = {
  name: 'Tutorial preparation',
  date: '2026-12-17',
  startTime: '10:00',
  endTime: '11:00',
  demand: 'MEDIUM',
};
