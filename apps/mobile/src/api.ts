// The ONLY file that talks to the API. Screens call these functions; they never call fetch themselves.
import { Platform } from 'react-native';
import type { Activity, NewActivity, Phrase } from './types';

// The API link: EXPO_PUBLIC_API_URL from apps/mobile/.env.local, or else the API on this computer.
export const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  Platform.select({ android: 'http://10.0.2.2:3001', default: 'http://127.0.0.1:3001' });

export class ApiError extends Error {}            // the API said no, e.g. "Name must be 1–120 characters"
export class ApiUnavailableError extends Error {} // we couldn't reach the API at all

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000); // give up after 8 seconds
  try {
    const response = await fetch(API_BASE + path, {
      ...init,
      signal: controller.signal,
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined
    });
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
  activities: () => request<{ items: Activity[] }>('/api/activities'),
  createActivity: (task: NewActivity) =>
    request<{ item: Activity }>('/api/activities', { method: 'POST', body: json(task) }),
  updateCompleted: (id: string, completed: boolean) =>
    request<{ item: Activity }>(`/api/activities/${encodeURIComponent(id)}`, { method: 'PATCH', body: json({ completed }) }),
  deleteActivity: (id: string) =>
    request<{ deleted: boolean }>(`/api/activities/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Talk
  phrases: () => request<{ items: Phrase[] }>('/api/phrases')
};
