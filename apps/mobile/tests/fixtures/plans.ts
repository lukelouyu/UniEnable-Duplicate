// A Plan my day answer in the exact wire shape of POST /api/plan (core/plans.py make_plan):
// UNWRAPPED, not { items: Plan[] }. Synthetic data only.
import type { Plan } from '../../src/types';
import { IDS } from './activities';

export const planWire = {
  date: '2026-12-17',
  energyBudget: 15,
  energy: 11,
  overBudget: false,
  sensoryClose: false,
  items: [
    {
      id: IDS.essay, name: 'Essay draft', start: '08:00', end: '08:55', reason: 'Priority 112',
    },
  ],
  missed: [
    { id: IDS.reading, name: 'Read chapter 3', reason: 'Not enough time left in this window.' },
  ],
  rounds: [
    {
      id: IDS.essay, name: 'Essay draft', start: '08:00', minutes: 25, breakMinutes: 5,
    },
    {
      id: IDS.essay, name: 'Essay draft', start: '08:30', minutes: 25, breakMinutes: 5,
    },
  ],
};

export const plan: Plan = planWire;

/** An empty plan: valid (no flexible tasks that day). */
export const emptyPlanWire = {
  date: '2026-12-18', energyBudget: 15, energy: 0, overBudget: false, sensoryClose: false, items: [], missed: [], rounds: [],
};
