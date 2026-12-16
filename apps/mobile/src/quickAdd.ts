// Turns the words a student picks in "Add a task" into the 1–5 ratings the planner uses.
// The numbers are a team decision: agree them with Luke before you change them.
// Tables from startingkit/PLANNER_ALGORITHM.md section 7.2 (Luke chose them for M7, 16 Dec 2026).

export type Importance = 'must' | 'should' | 'nice';
export type When = 'today' | 'tomorrow' | 'week' | 'later';

const IMPORTANCE: Record<Importance, number> = { must: 5, should: 3, nice: 1 };
const URGENCY: Record<When, number> = { today: 5, tomorrow: 4, week: 3, later: 1 };

export function ratingsFromWords(importance: Importance, when: When) {
  return {
    importance: IMPORTANCE[importance],
    urgency: URGENCY[when],
    commitment: 3 // the student didn't tell us, so we use the middle value
  };
}
