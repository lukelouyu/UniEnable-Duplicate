// The ONLY file that talks to the API. Screens call these functions; they never call fetch themselves.
import { getDeviceId } from './deviceId';
import type { Activity, ActivityChanges, NewActivity, Phrase, Plan, PlanPreferences } from './types';

// The API link: EXPO_PUBLIC_API_URL from apps/mobile/.env.local, or else Luke's online API.
export const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'https://unienabler-api.onrender.com';

export class ApiError extends Error {}            // the API said no, e.g. "Name must be 1–120 characters"
export class ApiUnavailableError extends Error {} // we couldn't reach the API at all

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000); // give up after 8 seconds
  try {
    const headers: Record<string, string> = { 'X-Device-Id': await getDeviceId() }; // so the API knows which phone's tasks
    if (init?.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(API_BASE + path, { ...init, signal: controller.signal, headers });
    const data = await response.json();
    if (response.status >= 500) throw new ApiUnavailableError('The API had a problem.');
    if (!response.ok) throw new ApiError(data.error || 'Request failed: ' + response.status);
    return data as T;
  } catch (error) {
    if (error instanceof ApiError || error instanceof ApiUnavailableError) throw error;
    throw new ApiUnavailableError('Could not reach the API.');
  } finally {
    clearTimeout(timer);
  }
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  // Tasks
  // Optional: only tasks from one date to another (YYYY-MM-DD), e.g. api.activities({ from: today, to: nextWeek })
  activities: (range: { from?: string; to?: string } = {}) => {
    const query = new URLSearchParams(Object.entries(range).filter(([, v]) => v) as [string, string][]).toString();
    return request<{ items: Activity[] }>('/api/activities' + (query ? '?' + query : ''));
  },
  createActivity: (task: NewActivity) =>
    request<{ item: Activity }>('/api/activities', { method: 'POST', body: json(task) }),
  updateCompleted: (id: string, completed: boolean) =>
    request<{ item: Activity }>(`/api/activities/${encodeURIComponent(id)}`, { method: 'PATCH', body: json({ completed }) }),
  // Edit a task: send only what changes, e.g. api.updateActivity(id, { name: 'Essay draft' })
  updateActivity: (id: string, changes: ActivityChanges) =>
    request<{ item: Activity }>(`/api/activities/${encodeURIComponent(id)}`, { method: 'PATCH', body: json(changes) }),
  deleteActivity: (id: string) =>
    request<{ deleted: boolean }>(`/api/activities/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Plan my day. plan() saves nothing; adoptPlan() is "Use this plan".
  // adoptPlan throws ApiError with a plain message if the plan is out of date: show it and offer a new plan.
  plan: (date: string, preferences: PlanPreferences = {}) =>
    request<Plan>('/api/plan', { method: 'POST', body: json({ date, preferences }) }),
  adoptPlan: (plan: Plan) =>
    request<{ items: Activity[] }>('/api/plan/adopt', {
      method: 'POST',
      body: json({
        date: plan.date,
        preferences: { energyBudget: plan.energyBudget },
        items: plan.items.map(({ id, start, end }) => ({ id, start, end }))
      })
    }),

  // Talk
  phrases: () => request<{ items: Phrase[] }>('/api/phrases')
};
