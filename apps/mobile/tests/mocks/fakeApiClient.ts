// A stand-in for the api.ts client that createAppServices uses. No network.
// Reads give the data passed in; changes answer like the API with made-up results.
import { ApiError } from '../../src/apiErrors';
import type { AppClient } from '../../src/services/appServices';
import type { Activity, Phrase, Plan } from '../../src/types';

/**
 * @param data - What phrases(), activities() and plan() give back. Defaults: nothing.
 * @returns A fake client.
 */
export function fakeApiClient(data: { phrases?: readonly Phrase[]; activities?: readonly Activity[]; plan?: Plan } = {}): AppClient {
  const tasks = [...(data.activities ?? [])];
  const find = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) throw new ApiError('not-found', 'Task not found', { status: 404 });
    return task;
  };
  return {
    phrases: async () => ({ items: [...(data.phrases ?? [])] }),
    activities: async () => ({ items: tasks.map((t) => ({ ...t })) }),
    createActivity: async (input) => {
      const item: Activity = {
        importance: null, urgency: null, commitment: null, ...input, id: `new-${tasks.length + 1}`, completed: false, priorityScore: null,
      } as Activity;
      tasks.push(item);
      return { item: { ...item } };
    },
    updateCompleted: async (id, completed) => {
      const task = find(id);
      task.completed = completed;
      return { item: { ...task } };
    },
    deleteActivity: async (id) => {
      find(id);
      tasks.splice(tasks.findIndex((t) => t.id === id), 1);
      return { deleted: true };
    },
    plan: async (date) => (data.plan ? { ...data.plan, date } : {
      date, energyBudget: 15, energy: 0, overBudget: false, sensoryClose: false, items: [], missed: [], rounds: [],
    }),
    adoptPlan: async () => ({ items: tasks.map((t) => ({ ...t })) }),
  };
}
