// M1b: an in-memory ActivityService with made-up tasks, so the Today screen works before it is
// connected to the API (M6). Nothing is saved: reloading the app brings back the same tasks.
// Reading copies the API's rules (date range, order). Changing tasks is not ready yet.
import { inDateRange, sortActivities } from '../activityOrder';
import { addDays } from '../dates';
import type { Activity, ActivityQuery } from '../types';
import type { ActivityService } from './contracts';
import { ServiceNotReadyError } from './notReady';

/** A task before the API would add its id, completed flag and priorityScore. */
type SeedTask = Omit<Activity, 'id' | 'completed' | 'priorityScore'> & { completed?: boolean };

/**
 * urgency² × (importance + commitment), or null when a rating is missing, as the API does.
 * @param t - The ratings.
 * @returns The score.
 */
export function priorityScoreOf(t: Pick<Activity, 'importance' | 'urgency' | 'commitment'>): number | null {
  if (t.importance === null || t.urgency === null || t.commitment === null) return null;
  return t.urgency * t.urgency * (t.importance + t.commitment);
}

/**
 * Made-up demo tasks around a given day: fake data only, no real people or modules besides the
 * example course code used throughout the guides. Covers the cases the Today screen must show:
 * flexible and fixed, done and not done, a planned slot, no ratings (no priority), more than 3 to
 * do, and a task just outside the 7-day range.
 * @param today - The day the demo is built around.
 * @returns The tasks.
 */
export function demoActivities(today: string): Activity[] {
  const day = (n: number) => addDays(today, n);
  const seed: SeedTask[] = [
    { name: 'Study session', date: day(0), startTime: '08:00', endTime: '18:00', demand: 'HIGH', importance: 5, urgency: 5, commitment: 4, durationMin: 120 },
    { name: 'Review slides', date: day(0), startTime: '08:00', endTime: '12:00', demand: 'MEDIUM', importance: 3, urgency: 4, commitment: 3, durationMin: 50, plannedStart: '08:05', plannedEnd: '08:55' },
    { name: 'Read chapter 3', date: day(0), startTime: '09:00', endTime: '17:00', demand: 'LOW', importance: 3, urgency: 3, commitment: 3, durationMin: 20 },
    { name: 'Email my tutor', date: day(0), startTime: '09:00', endTime: '17:00', demand: 'LOW', importance: null, urgency: null, commitment: null, durationMin: 10 },
    { name: 'Return library book', date: day(0), startTime: '09:00', endTime: '12:00', demand: 'LOW', importance: 2, urgency: 3, commitment: 2, durationMin: 15, completed: true },
    { name: 'CS2113 Tutorial', date: day(0), startTime: '10:00', endTime: '11:00', demand: 'MEDIUM', importance: 4, urgency: 5, commitment: 5 },
    { name: 'Submit essay', date: day(1), startTime: '08:00', endTime: '23:00', demand: 'HIGH', importance: 5, urgency: 5, commitment: 5, durationMin: 60 },
    { name: 'Prepare lab notes', date: day(1), startTime: '09:00', endTime: '13:00', demand: 'MEDIUM', importance: 4, urgency: 4, commitment: 3, durationMin: 45 },
    { name: 'Study group', date: day(1), startTime: '14:00', endTime: '15:00', demand: 'MEDIUM', importance: 3, urgency: 4, commitment: 4 },
    { name: 'Draft lab report', date: day(3), startTime: '10:00', endTime: '16:00', demand: 'HIGH', importance: 4, urgency: 3, commitment: 4, durationMin: 90 },
    { name: 'CS2113 Tutorial', date: day(6), startTime: '10:00', endTime: '11:00', demand: 'MEDIUM', importance: 4, urgency: 5, commitment: 5 },
    { name: 'Project meeting', date: day(7), startTime: '15:00', endTime: '16:00', demand: 'MEDIUM', importance: 4, urgency: 2, commitment: 4 },
  ];
  return seed.map((t, i) => ({
    ...t,
    id: `demo-${String(i + 1).padStart(2, '0')}`,
    completed: t.completed ?? false,
    priorityScore: priorityScoreOf(t),
  }));
}

/**
 * An ActivityService that reads from a fixed list in memory.
 * `list` behaves like GET /api/activities (inclusive from/to, order). Every change method
 * rejects with ServiceNotReadyError: adding, ticking off and deleting come in later milestones.
 * @param tasks - The tasks to serve (copied, so the caller can't change them later).
 * @returns The service.
 */
export function createMockActivityService(tasks: readonly Activity[]): ActivityService {
  const stored = tasks.map((t) => ({ ...t }));
  const notReady = () => Promise.reject(new ServiceNotReadyError('Changing tasks'));
  return {
    async list(query: ActivityQuery = {}) {
      return sortActivities(inDateRange(stored, query.from, query.to), query.order).map((t) => ({ ...t }));
    },
    create: notReady,
    setCompleted: notReady,
    update: notReady,
    remove: notReady,
  };
}
