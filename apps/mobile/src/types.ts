// The shapes of the data that comes from the API.
// Field names must match API.md exactly.

export type Demand = 'LOW' | 'MEDIUM' | 'HIGH';

// A task. The API calls tasks "activities".
export interface Activity {
  id: string;
  name: string;
  date: string;       // YYYY-MM-DD
  startTime: string;  // HH:mm
  endTime: string;    // HH:mm
  demand: Demand;
  importance: number | null; // 1–5, or null if the student didn't say
  urgency: number | null;
  commitment: number | null;
  completed: boolean;
  priorityScore?: number | null;
  durationMin?: number;
  energy?: number;    // shown as "Effort"
  sensory?: number;   // shown as "Busy-ness"
  plannedStart?: string; // HH:mm, set by "Use this plan"
  plannedEnd?: string;
}

// What you send to add a task: the API adds id, completed and priorityScore.
export type NewActivity = Omit<Activity, 'id' | 'completed' | 'priorityScore' | 'plannedStart' | 'plannedEnd'>;

// What you send to change a task: only the fields that change. null clears a rating or durationMin.
export type ActivityChanges = Partial<Omit<NewActivity, 'durationMin' | 'energy' | 'sensory'>> & {
  durationMin?: number | null;
  energy?: number | null;
  sensory?: number | null;
  completed?: boolean;
};

// Plan my day (POST /api/plan). Nothing is saved until "Use this plan".
export interface PlanItem { id: string; name: string; start: string; end: string; reason: string }
export interface Plan {
  date: string;          // YYYY-MM-DD
  energyBudget: number;
  energy: number;        // the day's total Effort
  overBudget: boolean;   // energy > energyBudget
  sensoryClose: boolean; // two high Busy-ness things less than 30 minutes apart
  items: PlanItem[];     // the suggested order, with a reason for each
  missed: { id: string; name: string; reason: string }[];
  rounds: { id: string; name: string; start: string; minutes: number; breakMinutes: number }[];
}
export interface PlanPreferences { energyBudget?: number } // 10, 15 or 20 in the app; 15 if left out

// A Talk phrase card.
export interface Phrase {
  id: string;
  group: string; // Help, Talking or Breaks
  icon: string;  // an emoji
  label: string; // the short words on the card
  text: string;  // the full sentence, shown big and spoken aloud
}
