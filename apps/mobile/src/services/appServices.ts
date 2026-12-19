// The services the app runs with (M1a addendum, M1b, M1d, M2–M6):
// - activities: this phone's tasks through /api/activities (M6 read, M7 add, M8 done, M9 delete);
// - planning: Plan my day through POST /api/plan and /api/plan/adopt (M10);
// - phrases: the API's GET /api/phrases (M4);
// - speech: Expo Speech (M3b);
// - chat: the Me / Them conversation, in memory only (M5);
// - auth: the real sign-in through /api/auth when accountsEnabled is on (Track A); while the flag
//   is off, the v0.1.0 in-memory mock (createMockAuthService) and no sign-in request is sent;
// - everything else: not-ready stand-ins, replaced by the milestone that builds each one.
import type { Services } from './ServiceContext';
import { createExpoSpeechService } from './expoSpeechService';
import { createSpeechRecognitionService } from './speechRecognitionService';
import { createAudioPreferences } from '../voice/audioPreferences';
import { api, type ApiClient } from '../api';
import { createRemoteActivityService } from './remoteActivityService';
import { createRemotePhraseService } from './remotePhraseService';
import { createRemotePlanningService } from './remotePlanningService';
import { createMemoryChatService } from './memoryChatService';
import { createMockAuthService } from './mockAuthService';
import { createRemoteAuthService } from './remoteAuthService';
import { createRemoteSeriesService } from './remoteSeriesService';
import { createRemoteNusmodsService } from './remoteNusmodsService';
import { appSession } from '../auth/session';
import { createTokenStorage } from '../auth/tokenStorage';
import { isEnabled } from '../featureFlags';
import type { AuthService } from './contracts';
import { throwsNotReady } from './notReady';
import { createNotificationScheduler, type ReminderDriver } from './notificationScheduler';
import { createExpoReminderDriver } from './expoReminderDriver';
import { withReminders } from './withReminders';
import { toIsoDate } from '../dates';

/**
 * Builds the app's services. Create once and keep the same object.
 * @param client - The api.ts client (tests pass a fake).
 * @returns The services.
 */
/** The parts of the api.ts client the app's services use. */
export type AppClient = Pick<ApiClient, 'phrases' | 'activities' | 'createActivity' | 'updateCompleted' | 'deleteActivity' | 'plan' | 'adoptPlan'>
  & Partial<Pick<ApiClient, 'register' | 'login' | 'refreshSession' | 'logout'>>
  & Partial<Pick<ApiClient, 'createSeries' | 'getSeries' | 'updateSeries' | 'deleteSeries'>>
  & Partial<Pick<ApiClient, 'nusmodsPreview' | 'nusmodsImport' | 'nusmodsReimport' | 'nusmodsImports' | 'nusmodsRemove'>>;

/** The series service when seriesEnabled is on and the client has the series calls (Track B). */
function chooseSeries(client: AppClient) {
  const {
    createSeries, getSeries, updateSeries, deleteSeries,
  } = client;
  if (!isEnabled('seriesEnabled') || !createSeries || !getSeries || !updateSeries || !deleteSeries) return undefined;
  return createRemoteSeriesService({
    createSeries, getSeries, updateSeries, deleteSeries,
  });
}

/** The NUSMods service when nusmodsEnabled is on and the client has the calls (Track D). */
function chooseNusmods(client: AppClient) {
  const {
    nusmodsPreview, nusmodsImport, nusmodsReimport, nusmodsImports, nusmodsRemove,
  } = client;
  if (!isEnabled('nusmodsEnabled') || !nusmodsPreview || !nusmodsImport || !nusmodsReimport || !nusmodsImports || !nusmodsRemove) {
    return undefined;
  }
  return createRemoteNusmodsService({
    nusmodsPreview, nusmodsImport, nusmodsReimport, nusmodsImports, nusmodsRemove,
  });
}

/**
 * The sign-in service: real when accountsEnabled is on and the client can sign in, else the mock.
 * Tests can pass their own with `auth`.
 */
function chooseAuth(client: AppClient, auth?: AuthService): AuthService {
  if (auth) return auth;
  const { register, login, refreshSession, logout } = client;
  if (isEnabled('accountsEnabled') && register && login && refreshSession && logout) {
    return createRemoteAuthService({
      register, login, refreshSession, logout,
    }, createTokenStorage(), appSession);
  }
  return createMockAuthService();
}

export function createAppServices(client: AppClient = api, auth?: AuthService, reminderDriver?: ReminderDriver): Services {
  const services = createBaseServices(client, auth);
  if (!isEnabled('remindersEnabled')) return services; // v0.1.0: no notification, no permission prompt
  const reminders = createNotificationScheduler({
    driver: reminderDriver ?? createExpoReminderDriver(),
    loadActivities: () => services.activities.list({ from: toIsoDate() }),
  });
  return withReminders(services, reminders); // Track C behind remindersEnabled
}

function createBaseServices(client: AppClient, auth?: AuthService): Services {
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
    auth: chooseAuth(client, auth), // Track A behind accountsEnabled
    series: chooseSeries(client), // Track B behind seriesEnabled
    nusmods: chooseNusmods(client), // Track D behind nusmodsEnabled
    // Track E behind voiceEnabled: with the flag off nothing loads and no mic permission is asked.
    ...(isEnabled('voiceEnabled')
      ? { voice: { recognition: createSpeechRecognitionService(), preferences: createAudioPreferences() } }
      : {}),
  };
}
