// Checks that what the API sent back really has the shape in types.ts.
// TypeScript types don't check anything at runtime, so api.ts runs every answer through these.
//
// Each reader takes `unknown` JSON and gives back a NEW, clean object, or null if the JSON
// doesn't match. Unknown extra fields are dropped. Only api.ts uses this file.
//
// One deliberate leniency: the API leaves an empty optional field out (durationMin, energy,
// sensory, plannedStart/plannedEnd). If one arrives as null instead, it is treated as left out.
import type { AuthSessionResponse } from './api';
import type { Account } from './authTypes';
import type {
  Activity, Demand, NonTeachingDate, NusmodsCounts, NusmodsDiff, NusmodsEntry, NusmodsImport, NusmodsPreview,
  NusmodsReimport, Phrase, Plan, PlanItem, PlanMissed, PlanRound, Series,
} from './types';

type JsonObject = Record<string, unknown>;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEMANDS: readonly Demand[] = ['LOW', 'MEDIUM', 'HIGH'];

/**
 * @param value - Any JSON value.
 * @returns True for a plain JSON object (not null, not an array).
 */
export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isString = (v: unknown): v is string => typeof v === 'string';
const isNonEmptyString = (v: unknown): v is string => isString(v) && v.length > 0;
const isTime = (v: unknown): v is string => isString(v) && TIME.test(v);
const isDate = (v: unknown): v is string => isString(v) && DATE.test(v);
const isInteger = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isRating = (v: unknown): v is number => isInteger(v) && v >= 1 && v <= 5;
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isDemand = (v: unknown): v is Demand => DEMANDS.some((d) => d === v);

/**
 * Reads an optional field that the API leaves out when empty.
 * @returns `{ ok: true, value }` (value undefined when left out or null), or `{ ok: false }` when it has the wrong type.
 */
function optional<T>(obj: JsonObject, key: string, check: (v: unknown) => v is T): { ok: true; value?: T } | { ok: false } {
  const v = obj[key];
  if (v === undefined || v === null) {
    return { ok: true };
  }
  return check(v) ? { ok: true, value: v } : { ok: false };
}

/**
 * Reads a rating field that must be present: 1–5 or null.
 * @returns The rating, null, or undefined when it is missing or invalid.
 */
function requiredRating(obj: JsonObject, key: string): number | null | undefined {
  if (!(key in obj)) {
    return undefined;
  }
  const v = obj[key];
  if (v === null) {
    return null;
  }
  return isRating(v) ? v : undefined;
}

/**
 * Reads one task as the API sends it.
 * @param value - Any JSON value.
 * @returns A clean Activity, or null if a required field is missing or any field has the wrong type.
 */
export function readActivity(value: unknown): Activity | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const {
    id, name, date, startTime, endTime, demand, completed, priorityScore,
  } = value;
  if (!isNonEmptyString(id) || !isString(name) || !isDate(date) || !isTime(startTime) || !isTime(endTime)) {
    return null;
  }
  if (!isDemand(demand) || typeof completed !== 'boolean') {
    return null;
  }
  if (!('priorityScore' in value) || (priorityScore !== null && !isFiniteNumber(priorityScore))) {
    return null;
  }
  const importance = requiredRating(value, 'importance');
  const urgency = requiredRating(value, 'urgency');
  const commitment = requiredRating(value, 'commitment');
  if (importance === undefined || urgency === undefined || commitment === undefined) {
    return null;
  }
  const durationMin = optional(value, 'durationMin', (v): v is number => isInteger(v) && v >= 1);
  const energy = optional(value, 'energy', isRating);
  const sensory = optional(value, 'sensory', isRating);
  const plannedStart = optional(value, 'plannedStart', isTime);
  const plannedEnd = optional(value, 'plannedEnd', isTime);
  const seriesId = optional(value, 'seriesId', isNonEmptyString);
  const occurrenceIndex = optional(value, 'occurrenceIndex', (v): v is number => isInteger(v) && v >= 0);
  const seriesOverride = optional(value, 'seriesOverride', (v): v is boolean => typeof v === 'boolean');
  const reminderMinutes = optional(value, 'reminderMinutes', (v): v is number => isInteger(v) && v >= 1 && v <= 1440);
  if (!seriesId.ok || !occurrenceIndex.ok || !seriesOverride.ok || !reminderMinutes.ok) {
    return null;
  }
  if (!durationMin.ok || !energy.ok || !sensory.ok || !plannedStart.ok || !plannedEnd.ok) {
    return null;
  }
  if ((plannedStart.value === undefined) !== (plannedEnd.value === undefined)) {
    return null; // planned times always come as a pair
  }

  const activity: Activity = {
    id,
    name,
    date,
    startTime,
    endTime,
    demand,
    importance,
    urgency,
    commitment,
    completed,
    priorityScore,
  };
  if (durationMin.value !== undefined) activity.durationMin = durationMin.value;
  if (energy.value !== undefined) activity.energy = energy.value;
  if (sensory.value !== undefined) activity.sensory = sensory.value;
  if (reminderMinutes.value !== undefined) activity.reminderMinutes = reminderMinutes.value;
  if (plannedStart.value !== undefined && plannedEnd.value !== undefined) {
    activity.plannedStart = plannedStart.value;
    activity.plannedEnd = plannedEnd.value;
  }
  if (seriesId.value !== undefined) {
    activity.seriesId = seriesId.value;
    if (occurrenceIndex.value !== undefined) activity.occurrenceIndex = occurrenceIndex.value;
    if (seriesOverride.value !== undefined) activity.seriesOverride = seriesOverride.value;
  }
  return activity;
}

/**
 * Reads one phrase card.
 * @param value - Any JSON value.
 * @returns A clean Phrase, or null if a field is missing or not a string (id must not be empty).
 */
export function readPhrase(value: unknown): Phrase | null {
  if (!isJsonObject(value)) {
    return null;
  }
  const {
    id, group, icon, label, text,
  } = value;
  if (!isNonEmptyString(id) || !isString(group) || !isString(icon) || !isString(label) || !isString(text)) {
    return null;
  }
  return {
    id, group, icon, label, text,
  };
}

/**
 * Reads every entry of a list with the same reader. Order is kept. An empty list is valid.
 * @param value - Any JSON value.
 * @param read - The reader for one entry.
 * @returns The clean list, or null if value isn't an array or any entry is invalid.
 */
export function readList<T>(value: unknown, read: (entry: unknown) => T | null): T[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const result: T[] = [];
  for (const entry of value) {
    const item = read(entry);
    if (item === null) {
      return null;
    }
    result.push(item);
  }
  return result;
}

/**
 * Reads `{ "items": [...] }`, the wrapper of every list answer.
 * @param body - The parsed response body.
 * @param read - The reader for one item.
 * @returns The items, or null if the wrapper or any item is invalid.
 */
export function readItems<T>(body: unknown, read: (entry: unknown) => T | null): T[] | null {
  return isJsonObject(body) ? readList(body.items, read) : null;
}

/**
 * Reads `{ "item": {...} }`, the answer of creating or changing a task.
 * @param body - The parsed response body.
 * @returns The task, or null if invalid.
 */
export function readItem(body: unknown): Activity | null {
  return isJsonObject(body) ? readActivity(body.item) : null;
}

/**
 * Reads `{ "deleted": true }`, the answer of deleting a task.
 * @param body - The parsed response body.
 * @returns True only for exactly `deleted: true`.
 */
export function readDeleted(body: unknown): boolean {
  return isJsonObject(body) && body.deleted === true;
}

function readPlanItem(value: unknown): PlanItem | null {
  if (!isJsonObject(value)) return null;
  const {
    id, name, start, end, reason,
  } = value;
  if (!isNonEmptyString(id) || !isString(name) || !isTime(start) || !isTime(end) || !isString(reason)) return null;
  return {
    id, name, start, end, reason,
  };
}

function readPlanMissed(value: unknown): PlanMissed | null {
  if (!isJsonObject(value)) return null;
  const { id, name, reason } = value;
  if (!isNonEmptyString(id) || !isString(name) || !isString(reason)) return null;
  return { id, name, reason };
}

function readPlanRound(value: unknown): PlanRound | null {
  if (!isJsonObject(value)) return null;
  const {
    id, name, start, minutes, breakMinutes,
  } = value;
  if (!isNonEmptyString(id) || !isString(name) || !isTime(start) || !isInteger(minutes) || !isInteger(breakMinutes)) return null;
  return {
    id, name, start, minutes, breakMinutes,
  };
}

/**
 * Reads the answer of POST /api/plan. It is NOT wrapped in `{ items }`.
 * @param body - The parsed response body.
 * @returns A clean Plan, or null if any field is missing or has the wrong type.
 */
export function readPlan(body: unknown): Plan | null {
  if (!isJsonObject(body)) {
    return null;
  }
  const {
    date, energyBudget, energy, overBudget, sensoryClose,
  } = body;
  if (!isDate(date) || !isInteger(energyBudget) || !isFiniteNumber(energy)) {
    return null;
  }
  if (typeof overBudget !== 'boolean' || typeof sensoryClose !== 'boolean') {
    return null;
  }
  const items = readList(body.items, readPlanItem);
  const missed = readList(body.missed, readPlanMissed);
  const rounds = readList(body.rounds, readPlanRound);
  if (!items || !missed || !rounds) {
    return null;
  }
  return {
    date, energyBudget, energy, overBudget, sensoryClose, items, missed, rounds,
  };
}

// ---------- Accounts (Track A) ----------

/**
 * Reads `{ "id": "...", "email": "..." }`, an account.
 * @returns The account, or null if invalid.
 */
export function readAccount(value: unknown): Account | null {
  if (!isJsonObject(value)) return null;
  const { id, email } = value;
  return isNonEmptyString(id) && isNonEmptyString(email) ? { id, email } : null;
}

/**
 * Reads the answer of register, login and refresh: `{ account, accessToken, refreshToken }`.
 * @returns The session, or null if invalid.
 */
export function readAuthSession(body: unknown): AuthSessionResponse | null {
  if (!isJsonObject(body)) return null;
  const account = readAccount(body.account);
  const { accessToken, refreshToken, claimedTasks } = body;
  if (!account || !isNonEmptyString(accessToken) || !isNonEmptyString(refreshToken)) return null;
  const claimed = typeof claimedTasks === 'number' && Number.isInteger(claimedTasks) && claimedTasks >= 0 ? claimedTasks : 0;
  return {
    account, accessToken, refreshToken, claimedTasks: claimed,
  };
}

/** Reads `{ "revoked": true }`, the answer of signing out. */
export function readRevoked(body: unknown): boolean {
  return isJsonObject(body) && body.revoked === true;
}

// ---------- Weekly series (Track B) ----------

/**
 * Reads `{ "series": {...} }`, the answer of the series endpoints.
 * @returns The series, or null if invalid.
 */
export function readSeriesBody(body: unknown): Series | null {
  if (!isJsonObject(body)) return null;
  const value = body.series;
  if (!isJsonObject(value)) return null;
  const {
    id, name, startTime, endTime, recurrence, firstDate, lastDate, demand,
  } = value;
  if (!isNonEmptyString(id) || !isString(name) || !isTime(startTime) || !isTime(endTime)) return null;
  if (recurrence !== 'WEEKLY' || !isDate(firstDate) || !isDate(lastDate) || !isDemand(demand)) return null;
  const importance = requiredRating(value, 'importance');
  const urgency = requiredRating(value, 'urgency');
  const commitment = requiredRating(value, 'commitment');
  if (importance === undefined || urgency === undefined || commitment === undefined) return null;
  const sessions = readList(value.sessions, readActivity);
  if (!sessions) return null;
  const series: Series = {
    id, name, startTime, endTime, recurrence, firstDate, lastDate, demand, importance, urgency, commitment, sessions,
  };
  if ('skippedDates' in value) {
    const skipped = readList(value.skippedDates, (d) => (isDate(d) ? d : null));
    if (!skipped) return null;
    series.skippedDates = skipped;
  }
  return series;
}

// ---------- NUSMods import (Track D) ----------

const isCount = (v: unknown): v is number => isInteger(v) && v >= 0;
const IMPORT_STATUSES = ['previewed', 'imported', 'reimported', 'failed'] as const;

function readCounts(value: unknown): NusmodsCounts | null {
  if (!isJsonObject(value)) return null;
  const { classes, exams, sessions } = value;
  if (!isCount(classes) || !isCount(exams) || !isCount(sessions)) return null;
  return { classes, exams, sessions };
}

/** Reads one NUSMods entry (a class or an exam). */
export function readNusmodsEntry(value: unknown): NusmodsEntry | null {
  if (!isJsonObject(value)) return null;
  const {
    id, kind, moduleCode, lessonType, classNo, day, startTime, endTime, venue,
  } = value;
  if (!isNonEmptyString(id) || (kind !== 'class' && kind !== 'exam') || !isNonEmptyString(moduleCode)) return null;
  if (!isString(lessonType) || !isString(classNo) || !isString(day) || !isTime(startTime) || !isTime(endTime)) return null;
  const dates = readList(value.dates, (d) => (isDate(d) ? d : null));
  if (!dates) return null;
  const entry: NusmodsEntry = {
    id, kind, moduleCode, lessonType, classNo, day, startTime, endTime, venue: isString(venue) ? venue : '', dates,
  };
  const { conflict } = value;
  if (isJsonObject(conflict)) {
    const c = conflict;
    if (!isNonEmptyString(c.id) || !isString(c.name) || !isDate(c.date) || !isTime(c.startTime) || !isTime(c.endTime)) return null;
    entry.conflict = {
      id: c.id, name: c.name, date: c.date, startTime: c.startTime, endTime: c.endTime,
    };
  } else if (conflict === null) {
    entry.conflict = null;
  }
  if (isCount(value.editedSessions)) entry.editedSessions = value.editedSessions;
  return entry;
}

function readNonTeaching(value: unknown): NonTeachingDate | null {
  if (!isJsonObject(value)) return null;
  const { start, end, label } = value;
  return isDate(start) && isDate(end) && isString(label) ? { start, end, label } : null;
}

/** Reads the answer of POST /api/nusmods/preview. */
export function readNusmodsPreview(body: unknown): NusmodsPreview | null {
  if (!isJsonObject(body)) return null;
  const { link, semester } = body;
  if (!isString(link) || !isJsonObject(semester)) return null;
  if (!isNonEmptyString(semester.id) || !isString(semester.name) || !isString(semester.year)) return null;
  const entries = readList(body.entries, readNusmodsEntry);
  const nonTeachingDates = readList(body.nonTeachingDates, readNonTeaching);
  const counts = readCounts(body.counts);
  if (!entries || !nonTeachingDates || !counts) return null;
  return {
    link, semester: { id: semester.id, name: semester.name, year: semester.year }, entries, nonTeachingDates, counts,
  };
}

/** Reads one saved import. */
export function readNusmodsImport(value: unknown): NusmodsImport | null {
  if (!isJsonObject(value)) return null;
  const {
    id, link, semester, semesterName, status, createdAt, updatedAt,
  } = value;
  if (!isNonEmptyString(id) || !isString(link) || !isString(semester) || !isString(semesterName)) return null;
  const knownStatus = IMPORT_STATUSES.find((s) => s === status);
  if (!knownStatus || !isString(createdAt) || !isString(updatedAt)) return null;
  const counts = readCounts(value.counts);
  if (!counts) return null;
  return {
    id, link, semester, semesterName, status: knownStatus, createdAt, updatedAt, counts,
  };
}

/** Reads `{ "import": {...} }`. */
export function readNusmodsImportBody(body: unknown): NusmodsImport | null {
  return isJsonObject(body) ? readNusmodsImport(body.import) : null;
}

function readDiff(value: unknown): NusmodsDiff | null {
  if (!isJsonObject(value)) return null;
  const added = readList(value.added, readNusmodsEntry);
  const removed = readList(value.removed, readNusmodsEntry);
  const changed = readList(value.changed, (c) => {
    if (!isJsonObject(c) || !isString(c.group)) return null;
    const before = readList(c.before, readNusmodsEntry);
    const after = readList(c.after, readNusmodsEntry);
    return before && after ? { group: c.group, before, after } : null;
  });
  if (!added || !removed || !changed || !isCount(value.unchanged)) return null;
  return {
    added, changed, removed, unchanged: value.unchanged,
  };
}

/** Reads the answer of POST /api/nusmods/reimport. */
export function readNusmodsReimport(body: unknown): NusmodsReimport | null {
  if (!isJsonObject(body) || typeof body.applied !== 'boolean') return null;
  const diff = readDiff(body.diff);
  if (!diff) return null;
  const result: NusmodsReimport = { diff, applied: body.applied };
  if (body.applied) {
    const saved = readNusmodsImport(body.import);
    if (!saved) return null;
    result.import = saved;
    if (isCount(body.sessionsKept)) result.sessionsKept = body.sessionsKept;
  }
  return result;
}
