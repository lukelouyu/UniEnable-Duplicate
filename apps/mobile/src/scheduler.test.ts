// The planner's SAFETY NET. Run it with:  npm run test:plan   (inside apps/mobile)
// Explained step by step in startingkit/PLANNER_ALGORITHM.md, section 6.
// If you change scheduler.ts and a test here goes red, read section 8.4 before you "fix" the test.

import test from 'node:test';
import assert from 'node:assert/strict';
import { optimizeDay, priority, time, type Task } from './scheduler.ts';

// ---------- Example tasks we reuse in many tests ----------
// Times are minutes after midnight: 600 = 10:00, 660 = 11:00.
const tutorial: Task = { id: 'class', name: 'CS2113 Tutorial', start: 600, end: 660, fixed: true, energy: 3, sensory: 4 };
const study: Task = { id: 'study', name: 'Study session', start: 480, end: 1200, duration: 90, fixed: false, urgency: 5, importance: 5, commitment: 4, energy: 4, sensory: 2 };
const slides: Task = { id: 'slides', name: 'Review slides', start: 480, end: 600, duration: 45, fixed: false, urgency: 4, importance: 3, commitment: 3, energy: 2, sensory: 1 };
const reading: Task = { id: 'read', name: 'Read chapter 3', start: 480, end: 1200, duration: 20, fixed: false, energy: 2, sensory: 1 };

test('1. priority = urgency² × (importance + commitment)', () => {
  assert.equal(priority(study), 225);   // 5 × 5 × (5 + 4)
  assert.equal(priority(slides), 96);   // 4 × 4 × (3 + 3)
});

test('2. a task with no ratings counts every rating as 3', () => {
  assert.equal(priority(reading), 54);  // 3 × 3 × (3 + 3)
});

test('3. the example day gives the plan we expect', () => {
  const plan = optimizeDay([tutorial, study, slides, reading]);
  const lines = plan.slots.map((s) => `${time(s.start)} ${s.task.name}`);
  assert.deepEqual(lines, ['08:00 Review slides', '09:15 Read chapter 3', '11:15 Study session']);
  assert.equal(plan.missed.length, 0);
});

test('4. fixed events keep their time and are never in the plan', () => {
  const plan = optimizeDay([tutorial, study]);
  assert.ok(plan.slots.every((s) => s.task.id !== 'class'));
});

test('5. finished tasks are skipped', () => {
  const plan = optimizeDay([{ ...reading, done: true }]);
  assert.equal(plan.slots.length, 0);
  assert.equal(plan.missed.length, 0);
});

test('6. nothing starts before "now", and starts are on the quarter hour', () => {
  const now = 10 * 60 + 7; // 10:07
  const plan = optimizeDay([study, reading], now);
  for (const s of plan.slots) {
    assert.ok(s.start >= now, `${s.task.name} starts too early`);
    assert.equal(s.start % 15, 0);
  }
});

test('7. a task that cannot fit is listed as missed, with a reason', () => {
  const tooLong = { ...slides, id: 'long', name: 'Long essay', duration: 200 }; // window is only 2 hours
  const plan = optimizeDay([tooLong]);
  assert.equal(plan.missed[0].task.id, 'long');
  assert.equal(plan.missed[0].reason, 'Not enough time left in this window.');
});

test('8. planned tasks keep at least 15 minutes away from fixed events', () => {
  const plan = optimizeDay([tutorial, study, slides, reading]);
  for (const s of plan.slots) {
    const gap = Math.max(tutorial.start - s.end, s.start - tutorial.end);
    assert.ok(gap >= 15, `${s.task.name} is too close to the tutorial`);
  }
});
