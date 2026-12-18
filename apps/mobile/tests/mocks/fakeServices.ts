// In-memory test doubles for every service contract (src/services/contracts.ts).
// Each factory call makes a NEW, separate instance, so tests never share state.
//
// Limits, on purpose:
// - FakeActivityService keeps the API's documented behaviour (ids, completed=false on create,
//   priorityScore, explicit completion, planned times cleared by schedule edits, 404 for unknown
//   ids) but does NOT repeat all of the server's validation. Contract tests for api.ts cover that.
// - Nothing here touches the network, the phone's storage or native modules.
import { ApiError } from '../../src/apiErrors';
import type {
  ActivityService, AdoptPlanResult, AppNotification, ChatMessage, ChatService, NotificationService,
  PhraseService, PlanningService, Speaker, SpeechService, SpeechStatus,
} from '../../src/services/contracts';
import type { Services } from '../../src/services/ServiceContext';
import type {
  Activity, ActivityChanges, ActivityQuery, AdoptPlanRequest, Demand, NewActivity, Phrase, Plan, PlanRequest,
} from '../../src/types';
import { SEED_PHRASES } from '../fixtures/phrases';
import { planWire } from '../fixtures/plans';
import { createFakeAuthService } from './fakeAuthService';

const DEMAND_RANK: Record<Demand, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
const SCHEDULE_FIELDS: readonly (keyof ActivityChanges)[] = ['date', 'startTime', 'endTime', 'durationMin'];

/** urgency² × (importance + commitment), or null when a rating is missing (as the API does). */
function priorityScore(a: Pick<Activity, 'importance' | 'urgency' | 'commitment'>): number | null {
  if (a.importance === null || a.urgency === null || a.commitment === null) return null;
  return a.urgency * a.urgency * (a.importance + a.commitment);
}

const chronological = (a: Activity, b: Activity) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);

/** Copies a task, so callers can't change the fake's stored state. */
const copy = (a: Activity): Activity => ({ ...a });

const notFound = () => new ApiError('not-found', 'Task not found', { status: 404 });

/** A stateful in-memory ActivityService. */
export interface FakeActivityService extends ActivityService {
  /** Makes the next call reject with this error (then behaves normally again). */
  failNext(error: Error): void;
}

/**
 * @param initial - Tasks to start with (copied).
 */
export function createFakeActivityService(initial: readonly Activity[] = []): FakeActivityService {
  const tasks = new Map(initial.map((a) => [a.id, copy(a)]));
  let nextId = 1;
  let pendingError: Error | null = null;

  /** Rejects with the prepared error once, if there is one. */
  function checkFailure(): void {
    if (pendingError) {
      const error = pendingError;
      pendingError = null;
      throw error;
    }
  }

  /** Sets an optional field on a task copy that is being built; null or undefined leaves it out. */
  function setOptional(a: Activity, key: 'durationMin' | 'energy' | 'sensory' | 'reminderMinutes', value: number | null | undefined): void {
    if (value === null || value === undefined) delete a[key];
    else a[key] = value;
  }

  return {
    failNext(error) { pendingError = error; },

    async list(query: ActivityQuery = {}) {
      checkFailure();
      const result = [...tasks.values()]
        .filter((a) => (!query.from || a.date >= query.from) && (!query.to || a.date <= query.to))
        .map(copy);
      if (query.order === 'priority') {
        return result.sort((a, b) => (b.priorityScore ?? -1) - (a.priorityScore ?? -1) || chronological(a, b));
      }
      if (query.order === 'demand') {
        return result.sort((a, b) => DEMAND_RANK[b.demand] - DEMAND_RANK[a.demand] || chronological(a, b));
      }
      return result.sort(chronological);
    },

    async create(input: NewActivity) {
      checkFailure();
      const ratings = {
        importance: input.importance ?? null,
        urgency: input.urgency ?? null,
        commitment: input.commitment ?? null,
      };
      const activity: Activity = {
        id: `fake-${nextId}`,
        name: input.name.trim(),
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        demand: input.demand,
        ...ratings,
        completed: false,
        priorityScore: priorityScore(ratings),
      };
      nextId += 1;
      setOptional(activity, 'durationMin', input.durationMin);
      setOptional(activity, 'energy', input.energy);
      setOptional(activity, 'sensory', input.sensory);
      setOptional(activity, 'reminderMinutes', input.reminderMinutes);
      tasks.set(activity.id, activity);
      return copy(activity);
    },

    async setCompleted(id: string, completed: boolean) {
      checkFailure();
      const current = tasks.get(id);
      if (!current) throw notFound();
      const updated = { ...current, completed }; // planned times are kept
      tasks.set(id, updated);
      return copy(updated);
    },

    async update(id: string, changes: ActivityChanges) {
      checkFailure();
      if (Object.keys(changes).length === 0) {
        throw new ApiError('validation', 'Nothing to change', { status: 400 });
      }
      const current = tasks.get(id);
      if (!current) throw notFound();
      const {
        durationMin, energy, sensory, reminderMinutes, ...rest
      } = changes;
      const updated: Activity = { ...current, ...rest };
      if ('durationMin' in changes) setOptional(updated, 'durationMin', durationMin);
      if ('energy' in changes) setOptional(updated, 'energy', energy);
      if ('sensory' in changes) setOptional(updated, 'sensory', sensory);
      if ('reminderMinutes' in changes) setOptional(updated, 'reminderMinutes', reminderMinutes);
      if (SCHEDULE_FIELDS.some((key) => key in changes)) {
        delete updated.plannedStart;
        delete updated.plannedEnd;
      }
      updated.priorityScore = priorityScore(updated);
      tasks.set(id, updated);
      return copy(updated);
    },

    async remove(id: string) {
      checkFailure();
      if (!tasks.delete(id)) throw notFound();
    },
  };
}

/** A PhraseService that gives fixed cards. */
export interface FakePhraseService extends PhraseService {
  /** Makes every later list() reject with this error (null: succeed again). */
  failWith(error: Error | null): void;
}

/**
 * @param phrases - The cards to give. Default: the nine seeded cards.
 */
export function createFakePhraseService(phrases: readonly Phrase[] = SEED_PHRASES): FakePhraseService {
  let failure: Error | null = null;
  return {
    failWith(error) { failure = error; },
    async list() {
      if (failure) throw failure;
      return phrases.map((p) => ({ ...p }));
    },
  };
}

/** A SpeechService that records what it was asked to say. Nothing is spoken. */
export interface FakeSpeechService extends SpeechService {
  /** Every text passed to speak(), in order. */
  readonly spoken: readonly string[];
  /** Ends the current phrase as if the phone finished speaking it. */
  finish(): void;
}

/**
 * @param isAvailable - False to act like a platform without speech.
 */
export function createFakeSpeechService(isAvailable = true): FakeSpeechService {
  const spoken: string[] = [];
  let status: SpeechStatus = 'idle';
  let endCurrent: (() => void) | null = null;

  function end(): void {
    status = 'idle';
    const done = endCurrent;
    endCurrent = null;
    done?.();
  }

  return {
    isAvailable,
    spoken,
    finish: end,
    getStatus: () => status,
    async stop() { end(); },
    speak(text: string) {
      if (!isAvailable) return Promise.reject(new Error('Speech is not available on this platform.'));
      end(); // only one phrase at a time
      spoken.push(text);
      status = 'speaking';
      return new Promise<void>((resolve) => { endCurrent = resolve; });
    },
  };
}

/** An in-memory ChatService. */
export function createFakeChatService(): ChatService {
  let messages: ChatMessage[] = [];
  let nextId = 1;
  return {
    list: () => messages,
    send(speaker: Speaker, text: string) {
      const trimmed = text.trim();
      if (!trimmed) return null;
      const message = { id: `message-${nextId}`, speaker, text: trimmed };
      nextId += 1;
      messages = [...messages, message];
      return message;
    },
    clear() { messages = []; },
  };
}

/** An in-memory NotificationService. */
export function createFakeNotificationService(): NotificationService {
  let shown: AppNotification[] = [];
  const listeners = new Set<() => void>();
  let nextId = 1;
  const changed = () => listeners.forEach((listener) => listener());
  return {
    show(notification) {
      const id = `notification-${nextId}`;
      nextId += 1;
      shown = [...shown, { ...notification, id }];
      changed();
      return id;
    },
    dismiss(id) {
      const before = shown.length;
      shown = shown.filter((n) => n.id !== id);
      if (shown.length !== before) changed();
    },
    list: () => shown,
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/** A local-preview PlanningService that records its requests. Adopting never claims to save. */
export interface FakePlanningService extends PlanningService {
  readonly generated: readonly PlanRequest[];
  readonly adopted: readonly AdoptPlanRequest[];
}

/**
 * @param result - The plan generate() gives (copied). Default: the fixture plan.
 */
export function createFakePlanningService(result: Plan = planWire): FakePlanningService {
  const generated: PlanRequest[] = [];
  const adopted: AdoptPlanRequest[] = [];
  return {
    mode: 'local-preview',
    generated,
    adopted,
    async generate(request) {
      generated.push(request);
      return structuredClone(result);
    },
    async adopt(request): Promise<AdoptPlanResult> {
      adopted.push(request);
      return { persisted: false, reason: 'local-preview' };
    },
  };
}

/** A full, separate set of fake services for one test. */
export function createFakeServices(overrides: Partial<Services> = {}): Services {
  return {
    activities: createFakeActivityService(),
    phrases: createFakePhraseService(),
    speech: createFakeSpeechService(),
    chat: createFakeChatService(),
    notifications: createFakeNotificationService(),
    planning: createFakePlanningService(),
    auth: createFakeAuthService(),
    ...overrides,
  };
}
