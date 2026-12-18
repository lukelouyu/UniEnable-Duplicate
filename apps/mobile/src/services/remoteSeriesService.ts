// Track B: weekly series through the API (via api.ts, which adds X-Device-Id and the access token).
import type { ApiClient } from '../api';
import type { SeriesService } from './contracts';

/** The parts of the api.ts client this service uses. */
export type SeriesClient = Pick<ApiClient, 'createSeries' | 'getSeries' | 'updateSeries' | 'deleteSeries'>;

/**
 * Makes the remote series service.
 * @param client - The api.ts client (tests pass a fake).
 */
export function createRemoteSeriesService(client: SeriesClient): SeriesService {
  return {
    create: (input) => client.createSeries(input),
    get: (id) => client.getSeries(id),
    update: (id, scope, sessionId, changes) => client.updateSeries(id, scope, sessionId, changes),
    async remove(id, scope, sessionId) {
      await client.deleteSeries(id, scope, sessionId);
    },
  };
}
