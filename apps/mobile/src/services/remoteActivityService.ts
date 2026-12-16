// The API-backed ActivityService: every call goes through api.ts, which adds X-Device-Id
// (fail-closed). M6 reads (GET), M7 adds (POST), M8 sets done / not done (PATCH { completed }),
// M9 deletes (DELETE). General editing has no screen in the MVP, so update() stays "not ready".
// No local copy is kept and nothing is saved on the phone. Nothing here retries a change.
import type { ApiClient } from '../api';
import type { ActivityService } from './contracts';
import { rejectsNotReady } from './notReady';

/** The parts of the api.ts client this service uses. */
export type ActivityClient = Pick<ApiClient, 'activities' | 'createActivity' | 'updateCompleted' | 'deleteActivity'>;

/**
 * Makes the remote task service.
 * @param client - The api.ts client.
 * @returns The service.
 */
export function createRemoteActivityService(client: ActivityClient): ActivityService {
  return {
    list: async (query) => (await client.activities(query)).items,
    create: async (input) => (await client.createActivity(input)).item,
    setCompleted: async (id, completed) => (await client.updateCompleted(id, completed)).item,
    update: rejectsNotReady('Changing a task'),
    remove: async (id) => { await client.deleteActivity(id); },
  };
}
