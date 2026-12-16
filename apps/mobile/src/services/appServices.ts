// The services the app runs with (M1a addendum, M1b, M1d):
// - activities: made-up tasks in memory around today (no API connection until M6);
// - phrases: the API's GET /api/phrases (M4);
// - speech: Expo Speech (M3b);
// - chat: the Me / Them conversation, in memory only (M5);
// - auth: the in-memory sign-in mock (createMockAuthService, until M1c);
// - everything else: not-ready stand-ins, replaced by the milestone that builds each one.
import type { Services } from './ServiceContext';
import { createMockActivityService, demoActivities } from './mockActivityService';
import { createExpoSpeechService } from './expoSpeechService';
import { api, type ApiClient } from '../api';
import { createRemotePhraseService } from './remotePhraseService';
import { createMemoryChatService } from './memoryChatService';
import { createMockAuthService } from './mockAuthService';
import { rejectsNotReady, throwsNotReady } from './notReady';

/**
 * Builds the app's services. Create once and keep the same object.
 * @param today - The day the demo tasks are built around (the phone's local date, YYYY-MM-DD).
 * @param client - The api.ts client (tests pass one with a fake fetch).
 * @returns The services.
 */
export function createAppServices(today: string, client: Pick<ApiClient, 'phrases'> = api): Services {
  return {
    activities: createMockActivityService(demoActivities(today)),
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
