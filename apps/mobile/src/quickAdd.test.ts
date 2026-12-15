import test from 'node:test';
import assert from 'node:assert/strict';
import { ratingsFromWords } from './quickAdd.ts';
import { priority, type Task } from './scheduler.ts';

// EXERCISE 1 (startingkit/PLANNER_ALGORITHM.md, section 7.2).
// These tests are switched OFF for now. When you start the exercise, change true to false.
const SKIP = true;

// A tiny helper: make a task from the two words, and give back its priority.
const score = (importance: 'must' | 'should' | 'nice', when: 'today' | 'tomorrow' | 'week' | 'later') => {
  const task: Task = { id: 'x', name: 'X', start: 480, end: 1200, duration: 30, fixed: false, ...ratingsFromWords(importance, when) };
  return priority(task);
};

test('Must do today has the highest priority', { skip: SKIP }, () => {
  assert.equal(score('must', 'today'), 200); // 5 × 5 × (5 + 3)
});

test('Must > Should > Nice, on the same day', { skip: SKIP }, () => {
  assert.ok(score('must', 'today') > score('should', 'today'));
  assert.ok(score('should', 'today') > score('nice', 'today'));
});

test('sooner comes first, for the same importance', { skip: SKIP }, () => {
  assert.ok(score('should', 'today') > score('should', 'tomorrow'));
  assert.ok(score('should', 'tomorrow') > score('should', 'week'));
  assert.ok(score('should', 'week') > score('should', 'later'));
});
