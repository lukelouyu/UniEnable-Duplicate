// The API-backed ActivityService (M6): reads this phone's tasks with GET /api/activities through
// api.ts, which adds X-Device-Id (fail-closed). Only reading is switched on in M6; adding (M7),
// completing (M8), editing and deleting (M9) say "isn't ready yet" until their milestones.
// No local copy is kept and nothing is saved on the phone.
import type { ApiClient } from '../api';
import type { ActivityService } from './contracts';
import { rejectsNotReady } from './notReady';

/**
 * Makes the remote task service.
 * @param client - The api.ts client (only activities() is used in M6).
 * @returns The service.
 */
export function createRemoteActivityService(client: Pick<ApiClient, 'activities'>): ActivityService {
  return {
    list: async (query) => (await client.activities(query)).items,
    create: rejectsNotReady('Adding a task'),
    setCompleted: rejectsNotReady('Marking a task done'),
    update: rejectsNotReady('Changing a task'),
    remove: rejectsNotReady('Deleting a task'),
  };
}
