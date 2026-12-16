// The API-backed PhraseService (M4): GET /api/phrases through api.ts (public: no device ID).
// api.ts checks every card's shape and rejects a malformed answer, a timeout, a network failure
// or a 429 with its own plain-words errors; this service passes them on unchanged and never
// falls back to the local seed silently (roadmap M4: fixtures are never labelled as server data).
import type { ApiClient } from '../api';
import type { PhraseService } from './contracts';

/**
 * Makes the remote phrase service.
 * @param client - The api.ts client (only its phrases() is used).
 * @returns The service.
 */
export function createRemotePhraseService(client: Pick<ApiClient, 'phrases'>): PhraseService {
  return { list: async () => (await client.phrases()).items };
}
