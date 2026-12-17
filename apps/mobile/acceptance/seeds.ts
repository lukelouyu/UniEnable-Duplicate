// The Django seeds from docs/REAL_USER_E2E.md ("Django seeds"), copied exactly.
// Each value is POSTed on its own; keys and generated fields are never sent.
import type { NewActivity } from '../src/types';

export const SEEDS = {
  F: {
    name: 'CS2113 T5 COM1-0210', date: '2027-01-27', startTime: '10:00', endTime: '11:00', demand: 'MEDIUM', energy: 3, sensory: 4,
  },
  X: {
    name: 'Debug CG3207', date: '2027-01-27', startTime: '08:00', endTime: '10:00', durationMin: 25, demand: 'HIGH', energy: 4, sensory: 2, urgency: 5, importance: 5, commitment: 4,
  },
  Y: {
    name: 'Team demo', date: '2027-01-27', startTime: '11:00', endTime: '13:00', durationMin: 25, demand: 'MEDIUM', energy: 3, sensory: 5, urgency: 4, importance: 3, commitment: 3,
  },
  Z: {
    name: 'PRIVATE-73 review', date: '2027-01-27', startTime: '14:00', endTime: '16:00', durationMin: 50, demand: 'LOW', energy: 2, sensory: 1, urgency: 2, importance: 3, commitment: null,
  },
  H: {
    name: 'Extra practical', date: '2027-01-27', startTime: '17:00', endTime: '18:00', demand: 'HIGH', energy: 4, sensory: 2,
  },
  L: {
    name: 'CS2113 L1 LT19', date: '2027-01-29', startTime: '16:00', endTime: '18:00', demand: 'HIGH',
  },
  I: {
    name: 'Internship shift', date: '2027-01-29', startTime: '15:30', endTime: '17:30', demand: 'MEDIUM',
  },
} satisfies Record<string, NewActivity>;

/** Day = F + X + Y + Z (persona B). */
export const DAY = { F: SEEDS.F, X: SEEDS.X, Y: SEEDS.Y, Z: SEEDS.Z };
