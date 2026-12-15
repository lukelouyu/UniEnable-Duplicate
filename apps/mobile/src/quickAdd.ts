// EXERCISE 1: turn the words from "Add a task" into the 1–5 ratings the planner uses.
// 👉 Follow startingkit/PLANNER_ALGORITHM.md, section 7.
//    Right now this function gives 3 for everything. Your job is to make it use the tables.
// The numbers are a team decision: agree them with Luke before you change them.

export type Importance = 'must' | 'should' | 'nice';
export type When = 'today' | 'tomorrow' | 'week' | 'later';

// TODO (section 7.1): add the IMPORTANCE and URGENCY tables here.

export function ratingsFromWords(importance: Importance, when: When) {
  // TODO (section 7.1): use the tables instead of 3.
  return {
    importance: 3,
    urgency: 3,
    commitment: 3 // the student didn't tell us, so we use the middle value
  };
}
