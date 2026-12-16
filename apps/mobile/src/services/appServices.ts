// The services the app runs with (M1a addendum, M1b, M1d, M2–M6):
// - activities: this phone's tasks through /api/activities (M6 read, M7 add, M8 done, M9 delete);
// - planning: Plan my day through POST /api/plan and /api/plan/adopt (M10);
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
import { createRemotePlanningService } from './remotePlanningService';
import { createMemoryChatService } from './memoryChatService';
import { createMockAuthService } from './mockAuthService';
import { throwsNotReady } from './notReady';

/**
 * Builds the app's services. Create once and keep the same object.
 * @param client - The api.ts client (tests pass a fake).
 * @returns The services.
 */
/** The parts of the api.ts client the app's services use. */
export type AppClient = Pick<ApiClient, 'phrases' | 'activities' | 'createActivity' | 'updateCompleted' | 'deleteActivity' | 'plan' | 'adoptPlan'>;

export function createAppServices(client: AppClient = api): Services {
  return {
    activities: createRemoteActivityService(client), // M6–M9, device-scoped
    phrases: createRemotePhraseService(client), // M4: GET /api/phrases (live check 16 Dec 2026)
    speech: createExpoSpeechService(), // M3b
    chat: createMemoryChatService(), // M5: in memory only
    notifications: {
      show: throwsNotReady('Notifications'),
      dismiss: throwsNotReady('Notifications'),
      list: () => [],
      subscribe: () => () => undefined,
    },
    planning: createRemotePlanningService(client), // M10
    auth: createMockAuthService(),
  };
}
