// The shapes of the data that comes from the API.
// Field names must match API.md exactly.
//
// There are three different shapes for a task, on purpose:
// - Activity:        what the API SENDS BACK (read). Some fields are left out when empty.
// - NewActivity:     what the app SENDS to add a task (create).
// - ActivityChanges: what the app SENDS to change a task (patch).
// The API sets id, completed (on create), priorityScore, plannedStart and plannedEnd itself,
// so they are not in NewActivity or ActivityChanges.

/** How demanding a task is. Not the same as Must / Should / Nice. */
export type Demand = 'LOW' | 'MEDIUM' | 'HIGH';

/** The orders GET /api/activities supports. `chronological` is the API's default. */
export type ActivityOrder = 'chronological' | 'priority' | 'demand';

/** A task as the API sends it back. The API calls tasks "activities". */
export interface Activity {
  /** UUID set by the API. */
  id: string;
  /** 1–120 characters, already trimmed by the API. */
  name: string;
  /** YYYY-MM-DD. */
  date: string;
  /** HH:mm, 24-hour. The start of the task's window. */
  startTime: string;
  /** HH:mm, 24-hour, after startTime on the same day. */
  endTime: string;
  demand: Demand;
  /** 1–5, or null if the student didn't say. Always present. */
  importance: number | null;
  /** 1–5, or null if the student didn't say. Always present. */
  urgency: number | null;
  /** 1–5, or null if the student didn't say. Always present. */
  commitment: number | null;
  completed: boolean;
  /** urgency² × (importance + commitment), worked out by the API. null if a rating is missing. Always present. */
  priorityScore: number | null;
  /** Minutes of work. Left out for a fixed event (a task with set times). */
  durationMin?: number;
  /** Effort, 1–5. Left out when not set. */
  energy?: number;
  /** Busy-ness, 1–5. Left out when not set. */
  sensory?: number;
  /** HH:mm, set by "Use this plan". Comes as a pair with plannedEnd, or not at all. */
  plannedStart?: string;
  /** HH:mm, set by "Use this plan". Comes as a pair with plannedStart, or not at all. */
  plannedEnd?: string;
  /** Track B: the weekly series this session belongs to. Left out for a one-off task. */
  seriesId?: string;
  /** Track B: 0 for the series' first session. Present with seriesId. */
  occurrenceIndex?: number;
  /** Track B: this session was changed on its own, so whole-series edits leave it alone. */
  seriesOverride?: boolean;
}

// ---------- Weekly series (Track B) ----------

/** Which sessions a series edit or delete applies to. */
export type SeriesScope = 'one' | 'future' | 'all';

/** A weekly repeating class (GET/POST /api/series). */
export interface Series {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  recurrence: 'WEEKLY';
  firstDate: string;
  lastDate: string;
  demand: Demand;
  importance: number | null;
  urgency: number | null;
  commitment: number | null;
  /** The sessions still on (skipped ones are left out), in order. */
  sessions: Activity[];
  /** Only in the answer to creating a series: the dates that were left out. */
  skippedDates?: string[];
}

/** What you send to make a series. Weekly on firstDate's weekday up to lastDate, minus skipDates. */
export interface NewSeries {
  name: string;
  startTime: string;
  endTime: string;
  demand: Demand;
  importance?: number | null;
  urgency?: number | null;
  commitment?: number | null;
  firstDate: string;
  lastDate: string;
  /** Holidays and other non-teaching days to leave out. */
  skipDates?: string[];
}

/** Fields a series edit can change. */
export type SeriesChanges = Partial<Pick<NewSeries, 'name' | 'startTime' | 'endTime' | 'demand' | 'importance' | 'urgency' | 'commitment'>>;

/** What you send to add a task (POST /api/activities). Leave a field out, or send null, when the student didn't say. */
export interface NewActivity {
  name: string;
  date: string;
  startTime: string;
  endTime: string;
  demand: Demand;
  importance?: number | null;
  urgency?: number | null;
  commitment?: number | null;
  /** Leave out or null for a fixed event. */
  durationMin?: number | null;
  energy?: number | null;
  sensory?: number | null;
}

/**
 * What you send to change a task (PATCH /api/activities/:id): only the fields that change.
 * null clears a rating, durationMin, energy or sensory. Must not be empty.
 * Changing date, startTime, endTime or durationMin clears plannedStart/plannedEnd on the API.
 */
export interface ActivityChanges {
  name?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  demand?: Demand;
  importance?: number | null;
  urgency?: number | null;
  commitment?: number | null;
  durationMin?: number | null;
  energy?: number | null;
  sensory?: number | null;
  /** Sets done (true) or not done (false). It is a set, not a toggle. */
  completed?: boolean;
}

/** Optional filters for GET /api/activities. from/to are inclusive YYYY-MM-DD dates. */
export interface ActivityQuery {
  from?: string;
  to?: string;
  order?: ActivityOrder;
}

// ---------- Plan my day ----------

/** A suggested time for a flexible task (POST /api/plan). */
export interface PlanItem { id: string; name: string; start: string; end: string; reason: string }
/** A flexible task that didn't fit, and why. */
export interface PlanMissed { id: string; name: string; reason: string }
/** One focus round of a planned task. */
export interface PlanRound { id: string; name: string; start: string; minutes: number; breakMinutes: number }

/** The answer of POST /api/plan. Nothing is saved until "Use this plan". */
export interface Plan {
  date: string;          // YYYY-MM-DD
  energyBudget: number;
  energy: number;        // the day's total Effort
  overBudget: boolean;   // energy > energyBudget
  sensoryClose: boolean; // two high Busy-ness things less than 30 minutes apart
  items: PlanItem[];     // the suggested order, with a reason for each
  missed: PlanMissed[];
  rounds: PlanRound[];
}

/** 10, 15 or 20 in the app; 15 if left out. The API accepts whole numbers 1–50. */
export interface PlanPreferences { energyBudget?: number }

/** The body of POST /api/plan. */
export interface PlanRequest { date: string; preferences?: PlanPreferences | null }

/** One item sent back to POST /api/plan/adopt: exactly the id, start and end the plan gave. */
export interface AdoptPlanItem { id: string; start: string; end: string }

/** The body of POST /api/plan/adopt: the same date and preferences as the plan, plus its items. */
export interface AdoptPlanRequest { date: string; preferences?: PlanPreferences | null; items: AdoptPlanItem[] }

// ---------- Talk ----------

/** A Talk phrase card. */
export interface Phrase {
  id: string;
  group: string; // Help, Talking or Breaks
  icon: string;  // an emoji
  label: string; // the short words on the card
  text: string;  // the full sentence, shown big and spoken aloud
}
