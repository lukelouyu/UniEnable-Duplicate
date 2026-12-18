// Track D: NUSMods import through the API (via api.ts, which adds X-Device-Id and the access token).
// The server fetches and reads NUSMods; the app only sends the share link and the student's choices.
import type { ApiClient } from '../api';
import type { NusmodsService } from './contracts';

/** The parts of the api.ts client this service uses. */
export type NusmodsClient = Pick<ApiClient, 'nusmodsPreview' | 'nusmodsImport' | 'nusmodsReimport' | 'nusmodsImports' | 'nusmodsRemove'>;

/**
 * Makes the remote NUSMods service.
 * @param client - The api.ts client (tests pass a fake).
 */
export function createRemoteNusmodsService(client: NusmodsClient): NusmodsService {
  return {
    preview: (link) => client.nusmodsPreview(link),
    importEntries: (link, entryIds) => client.nusmodsImport(link, entryIds),
    compare: (batchId, link) => client.nusmodsReimport(batchId, link, false),
    applyReimport: (batchId, link) => client.nusmodsReimport(batchId, link, true),
    list: () => client.nusmodsImports(),
    async remove(batchId) {
      await client.nusmodsRemove(batchId);
    },
  };
}
