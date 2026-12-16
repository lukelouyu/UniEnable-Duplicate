// The services the app runs with (M1a addendum, M1b, M1d, M2–M6):
// - activities: this phone's tasks from GET /api/activities (M6; reading only);
// - phrases: the API's GET /api/phrases (M4);
// - speech: Expo Speech (M3b);
// - chat: the Me / Them conversation, in memory only (M5);
// - auth: the in-memory sign-in mock (createMockAuthService, until M1c);
// - everything else: not-ready stand-ins, replaced by the milestone that builds each one.
import type { Services } from './ServiceContext';
import { createExpoSpeechService } from './expoSpeechService';
import { api, type ApiClient } from '../api';
import { createRemoteActivityService } from './remoteActivityService';
import { createRemotePhraseService } from './remotePhraseService';
import { createMemoryChatService } from './memoryChatService';
import { createMockAuthService } from './mockAuthService';
import { rejectsNotReady, throwsNotReady } from './notReady';

/**
 * Builds the app's services. Create once and keep the same object.
 * @param client - The api.ts client (tests pass a fake).
 * @returns The services.
 */
export function createAppServices(client: Pick<ApiClient, 'phrases' | 'activities'> = api): Services {
  return {
    activities: createRemoteActivityService(client), // M6: GET /api/activities, device-scoped
    phrases: createRemotePhraseService(client), // M4: GET /api/phrases (live check 16 Dec 2026)
    speech: createExpoSpeechService(), // M3b
    chat: createMemoryChatService(), // M5: in memory only
    notifications: {
      show: throwsNotReady('Notifications'),
      dismiss: throwsNotReady('Notifications'),
      list: () => [],
      subscribe: () => () => undefined,
    },
    planning: {
      mode: 'local-preview',
      generate: rejectsNotReady('Plan my day'),
      adopt: rejectsNotReady('Plan my day'),
    },
    auth: createMockAuthService(),
  };
}
