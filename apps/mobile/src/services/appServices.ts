// The services the app runs with (M1a addendum, M1b, M1d):
// - activities: made-up tasks in memory around today (no API connection until M6);
// - auth: the in-memory sign-in mock (createMockAuthService, until M1c);
// - everything else: not-ready stand-ins, replaced by the milestone that builds each one.
import type { Services } from './ServiceContext';
import { createMockActivityService, demoActivities } from './mockActivityService';
import { createMockAuthService } from './mockAuthService';
import { rejectsNotReady, throwsNotReady } from './notReady';

/**
 * Builds the app's services. Create once and keep the same object.
 * @param today - The day the demo tasks are built around (the phone's local date, YYYY-MM-DD).
 * @returns The services.
 */
export function createAppServices(today: string): Services {
  return {
    activities: createMockActivityService(demoActivities(today)),
    phrases: { list: rejectsNotReady('Phrase cards') },
    speech: {
      isAvailable: false,
      speak: rejectsNotReady('Speaking phrases'),
      stop: rejectsNotReady('Speaking phrases'),
      getStatus: () => 'idle',
    },
    chat: { list: () => [], send: throwsNotReady('Chat'), clear: throwsNotReady('Chat') },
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
