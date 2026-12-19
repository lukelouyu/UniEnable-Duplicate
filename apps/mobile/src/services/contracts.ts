// The service contracts: what screens and hooks may ask for, without knowing HOW it is done.
//
// Each contract can have more than one implementation: a remote one (through api.ts),
// a local one, and test doubles. Screens get them from ServiceContext, so a test can give
// a screen fake services and the real app can give it real ones.
//
// M0 defines only the contracts. Real implementations come with their milestones:
// phrases M4, chat M5, activities M6–M9, speech M3b, planning M10a–M10c, sign-in M1c
// (mock only in M1b; the AuthService contract below is PROVISIONAL, see src/authTypes.ts).
import type {
  Account, AuthState, Credentials, RegisterResult, RegistrationRequest, SignOutResult,
} from '../authTypes';
import type {
  Activity, ActivityChanges, ActivityQuery, AdoptPlanRequest, NewActivity, Phrase, Plan, PlanRequest,
  NewSeries, NusmodsImport, NusmodsPreview, NusmodsReimport, Series, SeriesChanges, SeriesScope,
} from '../types';

/**
 * The student's tasks. Remote implementations go through api.ts and reject with its errors
 * (ApiError, ApiUnavailableError, ApiResponseError, ApiIdentityError). No implementation retries
 * a change on its own.
 */
export interface ActivityService {
  /**
   * Gets tasks.
   * @param query - Optional inclusive from/to dates and order.
   * @returns The tasks, in the order asked for (chronological by default).
   */
  list(query?: ActivityQuery): Promise<Activity[]>;
  /**
   * Adds a task. Not safe to repeat: if the outcome is uncertain, reload the list instead.
   * @returns The saved task, with its new id; completed is always false.
   */
  create(input: NewActivity): Promise<Activity>;
  /**
   * Sets a task done or not done. A set, not a toggle, so repeating it gives the same result.
   * @returns The task as saved. Adopted planned times are kept.
   */
  setCompleted(id: string, completed: boolean): Promise<Activity>;
  /**
   * Changes some of a task's fields. Changing date, times or durationMin clears planned times.
   * @returns The task as saved.
   */
  update(id: string, changes: ActivityChanges): Promise<Activity>;
  /**
   * Deletes a task for good. There is no restore: re-adding makes a NEW task with a new id.
   * Rejects with kind 'not-found' if the task doesn't exist (or was already deleted).
   */
  remove(id: string): Promise<void>;
}

/** The Talk phrase cards. */
export interface PhraseService {
  /**
   * Gets the phrase cards in their display order. An empty list is a valid answer.
   */
  list(): Promise<Phrase[]>;
}

/** Whether the phone is speaking. */
export type SpeechStatus = 'idle' | 'speaking';

/** Speaks text aloud (Expo Speech in M3b). Only one phrase is spoken at a time. */
export interface SpeechService {
  /** False on a platform that can't speak; then speak() rejects. */
  readonly isAvailable: boolean;
  /**
   * Speaks text, stopping anything already being spoken first.
   * @returns Resolves when speaking ends or is stopped; rejects if speech fails.
   */
  speak(text: string): Promise<void>;
  /** Stops speaking. Does nothing when idle. */
  stop(): Promise<void>;
  /** @returns Whether the phone is speaking now. */
  getStatus(): SpeechStatus;
}

/** The answer to the microphone permission question. */
export type MicPermission = 'granted' | 'denied';

/** What a listening session reports back (Track E). */
export interface SpeechRecognitionHandlers {
  /** The words heard so far; `final` is true for the last result of the session. */
  onText(text: string, final: boolean): void;
  /** A problem, in plain words. The session then ends. */
  onError(message: string): void;
  /** The session ended (after the last result, an error or stop()). */
  onEnd(): void;
}

/**
 * Speech to text on the phone (Track E, voiceEnabled). Nothing heard is saved or sent by the app.
 * When the phone can't recognise speech, isAvailable is false and the chat stays typed only.
 */
export interface SpeechRecognitionService {
  readonly isAvailable: boolean;
  /** Asks for the microphone. The student can say no; the chat still works. */
  requestPermission(): Promise<MicPermission>;
  /** Starts one listening session. */
  start(handlers: SpeechRecognitionHandlers): Promise<void>;
  /** Stops listening; the last words heard are still reported. */
  stop(): void;
}

/** Audio settings for this session only (Track E). Nothing is stored on the phone. */
export interface AudioPreferences {
  /** Spoken hints: short spoken cues such as "Listening". Off by default. */
  spokenHints(): boolean;
  setSpokenHints(on: boolean): void;
}

/** Who wrote a chat message: the student (Me) or the other person (Them). */
export type Speaker = 'me' | 'them';

/** One chat message. */
export interface ChatMessage {
  id: string;
  speaker: Speaker;
  text: string;
}

/**
 * The Me / Them chat. Kept in memory only: never uploaded and never saved on the phone.
 * The messages are gone when the app closes.
 */
export interface ChatService {
  /** @returns The messages, oldest first. */
  list(): readonly ChatMessage[];
  /**
   * Adds a message. The text is trimmed.
   * @returns The new message, or null when the text is blank (nothing is added).
   */
  send(speaker: Speaker, text: string): ChatMessage | null;
  /** Removes every message. Callers ask the student to confirm first. */
  clear(): void;
}

/** The kind of message a notification gives. */
export type NotificationTone = 'success' | 'error' | 'info';

/** A message shown to the student, such as "Task deleted · Undo". */
export interface AppNotification {
  id: string;
  tone: NotificationTone;
  /** Plain words; read out by screen readers. */
  message: string;
  /** An optional button, such as Undo. */
  action?: { label: string; onPress: () => void };
  /** True: stays until dismissed. Critical messages must not disappear by themselves. */
  persistent: boolean;
}

/** Shows and removes notifications. */
export interface NotificationService {
  /**
   * Shows a notification.
   * @returns Its id, for dismiss().
   */
  show(notification: Omit<AppNotification, 'id'>): string;
  /** Removes a notification. Unknown ids are ignored. */
  dismiss(id: string): void;
  /** @returns The notifications being shown, oldest first. */
  list(): readonly AppNotification[];
  /**
   * Calls listener after every change.
   * @returns A function that stops the calls.
   */
  subscribe(listener: () => void): () => void;
}

/**
 * Where a plan comes from. 'local-preview' plans on the phone and saves nothing;
 * 'remote' uses POST /api/plan and /api/plan/adopt.
 */
export type PlanningMode = 'local-preview' | 'remote';

/**
 * The result of "Use this plan". `persisted: true` only after the API confirmed it saved
 * the times; then `items` is ALL of that day's tasks. A local preview never claims to have saved.
 */
export type AdoptPlanResult =
  | { persisted: true; items: Activity[] }
  | { persisted: false; reason: 'local-preview' };

/**
 * Weekly series (Track B). Sessions are normal tasks: they also come back from ActivityService.
 * Rejects with api.ts errors; a clash is kind 'conflict' with a message that names it.
 */
export interface SeriesService {
  create(input: NewSeries): Promise<Series>;
  get(id: string): Promise<Series>;
  /** @param sessionId - The opened session; needed for 'one' and 'future'. */
  update(id: string, scope: SeriesScope, sessionId: string | null, changes: SeriesChanges): Promise<Series>;
  remove(id: string, scope: SeriesScope, sessionId: string | null): Promise<void>;
}

/** Plan my day. */
export interface PlanningService {
  /** Says whether adopting can save (remote) or only preview (local). */
  readonly mode: PlanningMode;
  /**
   * Makes a plan for one day. Saves nothing.
   * @returns The plan, in the shape of POST /api/plan.
   */
  generate(request: PlanRequest): Promise<Plan>;
  /**
   * "Use this plan": send exactly the date, preferences and item id/start/end the plan gave.
   * Remote: rejects with kind 'conflict' (409) when the plan is out of date.
   */
  adopt(request: AdoptPlanRequest): Promise<AdoptPlanResult>;
}

/**
 * This phone's anonymous device ID (sent as X-Device-Id). It is a scope, not a login:
 * anyone who has the ID can use its tasks. No HTTP and no UI here.
 */
export interface DeviceIdentityService {
  /**
   * Gives the same ID every time. Makes and saves one on first use.
   * Rejects (DeviceIdentityError) when storage fails or holds a bad value: it never makes a
   * replacement ID silently, so tasks are never sent under the wrong scope.
   */
  getDeviceId(): Promise<string>;
}

/**
 * PROVISIONAL. Optional sign-in (roadmap §2.1.1, §3.3.1). Guest is the default: nothing in the app
 * may require an account. Remote implementations (M1c) go through api.ts only and keep tokens in
 * their own storage; screens only ever see AuthState and Account, never tokens or passwords.
 * Failures reject with api.ts errors: kind 'unauthorized' (401), 'forbidden' (403),
 * 'account-exists' (409 on register), 'rate-limited', 'network', 'timeout', and so on.
 */
export interface AuthService {
  /** @returns The current state. Starts as 'initialising' until restore() finishes. */
  getState(): AuthState;
  /**
   * Calls `listener` after every state change.
   * @returns A function that stops the calls.
   */
  subscribe(listener: () => void): () => void;
  /**
   * Startup: loads a saved session if there is one. Never rejects: on failure the state becomes
   * 'error' (recoverable), so the app still opens as a guest.
   * @returns The state after starting up.
   */
  restore(): Promise<AuthState>;
  /**
   * Signs in. State: 'authenticating', then 'authenticated' (or back to 'guest' on failure).
   * A second call while one is running gets the same result; it does not send twice.
   * @returns The signed-in account.
   */
  signIn(credentials: Credentials): Promise<Account>;
  /**
   * Creates an account. Rejects with kind 'account-exists' when the email is taken.
   * @returns The account, and whether this also signed the student in.
   */
  register(request: RegistrationRequest): Promise<RegisterResult>;
  /**
   * Gets a new access token while signed in. State: 'refreshing', then 'authenticated'.
   * If the server says the session is no longer valid (401), the state becomes 'guest'.
   * Network, 429 and 5xx failures keep the session. Never called for a 403.
   */
  refresh(): Promise<void>;
  /**
   * Signs out. The state always becomes 'guest', even offline.
   * @returns Whether the server confirmed it (see SignOutResult).
   */
  signOut(): Promise<SignOutResult>;
}

/**
 * NUSMods import (Track D). Nothing is saved until importEntries or applyReimport.
 * Imported classes and exams come back from ActivityService like any other task.
 */
export interface NusmodsService {
  /** Reads a share link. Saves nothing. */
  preview(link: string): Promise<NusmodsPreview>;
  /** Saves the chosen entries as one import. */
  importEntries(link: string, entryIds: string[]): Promise<NusmodsImport>;
  /** What re-importing this link would change. Saves nothing. */
  compare(batchId: string, link: string): Promise<NusmodsReimport>;
  /** Applies a re-import the student confirmed. */
  applyReimport(batchId: string, link: string): Promise<NusmodsReimport>;
  /** The saved imports, newest first. */
  list(): Promise<NusmodsImport[]>;
  /** Removes an import's classes and exams. Manual tasks stay. */
  remove(batchId: string): Promise<void>;
}
