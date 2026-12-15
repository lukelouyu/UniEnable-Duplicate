// PRACTICE DAY for the planner. Run it with:  npm run try:plan   (inside apps/mobile)
// Change the tasks, run it again, and guess the result first: startingkit/PLANNER_ALGORITHM.md, section 5.

import { optimizeDay, time, type Task } from '../src/scheduler.ts';

const tasks: Task[] = [
  { id: 'class', name: 'CS2113 Tutorial', start: 600, end: 660, fixed: true, energy: 3, sensory: 4 },
  { id: 'study', name: 'Study session', start: 480, end: 1200, duration: 90, fixed: false, urgency: 5, importance: 5, commitment: 4, energy: 4, sensory: 2 },
  { id: 'slides', name: 'Review slides', start: 480, end: 600, duration: 45, fixed: false, urgency: 4, importance: 3, commitment: 3, energy: 2, sensory: 1 },
  { id: 'read', name: 'Read chapter 3', start: 480, end: 1200, duration: 20, fixed: false, energy: 2, sensory: 1 },
];
const plan = optimizeDay(tasks, 0);
for (const s of plan.slots) console.log(time(s.start), '-', time(s.end), s.task.name, '|', s.reason);
for (const m of plan.missed) console.log('NOT PLANNED:', m.task.name, '|', m.reason);
console.log('energy', plan.energy, 'score', plan.score, 'penalty', plan.penalty, 'loud close', plan.close);
for (const r of plan.rounds) console.log('  round', time(r.start), r.len, 'min, then', r.pause, 'min break', r.task.name);
