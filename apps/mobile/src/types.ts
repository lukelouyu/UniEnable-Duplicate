// The shapes of the data that comes from the API.
// Field names must match apps/api/README.md exactly.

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
}

// What you send to add a task: the API adds id, completed and priorityScore.
export type NewActivity = Omit<Activity, 'id' | 'completed' | 'priorityScore'>;

// A Talk phrase card.
export interface Phrase {
  id: string;
  group: string; // Help, Talking or Breaks
  icon: string;  // an emoji
  label: string; // the short words on the card
  text: string;  // the full sentence, shown big and spoken aloud
}
