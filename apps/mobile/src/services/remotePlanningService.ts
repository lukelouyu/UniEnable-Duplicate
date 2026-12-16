// M10: Plan my day through the API (POST /api/plan, POST /api/plan/adopt), via api.ts, which adds
// X-Device-Id. The server runs the same planner as scheduler.ts (core/planner.py, parity-tested)
// on this phone's own tasks, with its own clock (Singapore time).
// - generate() saves nothing.
// - adopt() saves the planned times; the API answers 409 when the tasks changed or a start time
//   has passed. It is never retried here.
import type { ApiClient } from '../api';
import type { Plan } from '../types';
import type { PlanningService } from './contracts';

/** The energy budget the API uses when none is sent. */
export const DEFAULT_ENERGY_BUDGET = 15;

/**
 * Makes the remote planning service.
 * @param client - The api.ts client.
 * @returns The service, in 'remote' mode.
 */
export function createRemotePlanningService(client: Pick<ApiClient, 'plan' | 'adoptPlan'>): PlanningService {
  return {
    mode: 'remote',
    generate: (request) => client.plan(request.date, request.preferences ?? {}),
    async adopt({ date, preferences, items }) {
      // api.adoptPlan reads only date, energyBudget and each item's id/start/end, and sends
      // exactly those. The other Plan fields are filled in only to satisfy its type.
      const plan: Plan = {
        date,
        energyBudget: preferences?.energyBudget ?? DEFAULT_ENERGY_BUDGET,
        energy: 0,
        overBudget: false,
        sensoryClose: false,
        items: items.map((item) => ({ ...item, name: '', reason: '' })),
        missed: [],
        rounds: [],
      };
      const saved = await client.adoptPlan(plan);
      return { persisted: true, items: saved.items };
    },
  };
}
