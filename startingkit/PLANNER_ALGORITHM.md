# The "Plan my day" algorithm — how it works and how to build on it

This guide explains the **task optimisation algorithm**: the code behind **Plan my day**, which decides *what to do when*. It assumes you've never written an algorithm before.

You'll go in this order:
1. **Understand** what the planner does, in plain words, with a real example (sections 1–4).
2. **Run** it yourself and see the result (section 5).
3. **Build a safety net** of tests, so you can't break it by accident (section 6).
4. **Make two changes**, step by step: an easy one, then a real new rule (sections 7–8).
5. Learn the **recipe** for any future change (section 9).

Do every section in order. Each one ends with a **✅ Check**.

**Before you start:**
- You can run the app ([TEAMMATE_GUIDE section 3](TEAMMATE_GUIDE.md#3-run-the-app)) and you've done [TEAMMATE_GUIDE section 4](TEAMMATE_GUIDE.md#4-learn-how-to-code-in-react-native).
- **Talk to Luke first.** He owns the planning logic. Only **one person changes the planner at a time**, so agree who's doing what.

## Contents

- [1. What the planner does, in plain words](#1-what-the-planner-does-in-plain-words)
- [2. The words you need](#2-the-words-you-need)
- [3. How it works, step by step (with a real example)](#3-how-it-works-step-by-step-with-a-real-example)
   - [3.1 Step 1: Sort the boxes](#31-step-1-sort-the-boxes)
   - [3.2 Step 2: Give each task a priority number](#32-step-2-give-each-task-a-priority-number)
   - [3.3 Step 3: List every possible start time](#33-step-3-list-every-possible-start-time)
   - [3.4 Step 4: Count discomfort points (the penalty)](#34-step-4-count-discomfort-points-the-penalty)
   - [3.5 Step 5: Try the combinations](#35-step-5-try-the-combinations)
   - [3.6 Step 6: Pick the winner](#36-step-6-pick-the-winner)
   - [3.7 Step 7: Explain the answer](#37-step-7-explain-the-answer)
- [4. Where each step is in the code](#4-where-each-step-is-in-the-code)
- [5. Run it yourself](#5-run-it-yourself)
   - [5.1 Make a branch](#51-make-a-branch)
   - [5.2 Tell TypeScript to skip test and practice files](#52-tell-typescript-to-skip-test-and-practice-files)
   - [5.3 The two planner commands](#53-the-two-planner-commands)
   - [5.4 The practice day](#54-the-practice-day)
   - [5.5 Run it](#55-run-it)
   - [5.6 Play with it](#56-play-with-it)
- [6. Build your safety net (tests)](#6-build-your-safety-net-tests)
   - [6.1 Open the test file](#61-open-the-test-file)
   - [6.2 Run the tests](#62-run-the-tests)
   - [6.3 See a test catch a mistake (on purpose)](#63-see-a-test-catch-a-mistake-on-purpose)
- [7. Exercise 1 (easy): turn "Must do / Today" into ratings](#7-exercise-1-easy-turn-must-do--today-into-ratings)
   - [7.1 Switch on the tests and watch them fail](#71-switch-on-the-tests-and-watch-them-fail)
   - [7.2 Write the translator](#72-write-the-translator)
   - [7.3 Think about the numbers](#73-think-about-the-numbers)
- [8. Exercise 2 (real change): keep lunch free](#8-exercise-2-real-change-keep-lunch-free)
   - [8.1 Write the test first, and watch it fail](#81-write-the-test-first-and-watch-it-fail)
   - [8.2 Add the lunch rule: 3 small edits in `scheduler.ts`](#82-add-the-lunch-rule-3-small-edits-in-schedulerts)
   - [8.3 Run the tests: a surprise!](#83-run-the-tests-a-surprise)
   - [8.4 Decide, then update the test](#84-decide-then-update-the-test)
   - [8.5 Save it](#85-save-it)
- [9. The recipe for any new rule](#9-the-recipe-for-any-new-rule)
- [10. Where the planner runs: in the app now, on the server later](#10-where-the-planner-runs-in-the-app-now-on-the-server-later)
- [11. If something goes wrong](#11-if-something-goes-wrong)

---

## 1. What the planner does, in plain words

Imagine your day is an **empty shelf** from 08:00 to 20:00.

- Some boxes are **glued down**: classes and other **fixed** events. They never move.
- Other boxes are **loose**: **flexible** tasks like "Study session (90 minutes, any time today)". The planner decides where they go.

The planner's job is a puzzle:

> **Fit the most important loose boxes onto the shelf, without overlapping the glued ones, and make the day as comfortable as possible.**

"Comfortable" means things like: do hard work when you have the most energy, don't put two noisy things close together, and don't pack in more effort than you can handle.

It does **not** save anything. It only **suggests** a plan. The student presses **Use this plan** to keep it, and the app sends the plan to **Luke's server** (`POST /plan/adopt`). Nothing is saved on the phone.

<sub>[↑ Back to contents](#contents)</sub>

---

## 2. The words you need

The planner counts time in **minutes after midnight**, because numbers are easier to compare than "09:30".

| Time | Minutes | How |
|---|---|---|
| 08:00 | 480 | 8 × 60 |
| 10:00 | 600 | 10 × 60 |
| 12:30 | 750 | 12 × 60 + 30 |

The code has two helpers for this: `minute('12:30')` → `750`, and `time(750)` → `'12:30'`.

| Word in the code | What it means | Word on screen (glossary) |
|---|---|---|
| `fixed: true` | A glued box: it has a set start and end (a class) | **Set time** |
| `fixed: false` | A loose box: the planner picks the time | **Any time in a window** |
| `start`, `end` | For a fixed event, its time. For a flexible task, its **window**: the earliest start and latest finish | |
| `duration` | How many minutes a flexible task needs | |
| `urgency`, `importance`, `commitment` | Ratings from 1 to 5 | |
| `priority` | One number saying how important a task is (section 3.2) | |
| `energy` | How tiring a task is, 1 to 5 | **Effort** |
| `sensory` | How noisy or busy a place is, 1 to 5 | **Busy-ness** |
| `cap` | The most effort points for one day (default 15) | **Effort budget** |
| `peak`, `peakEnd` | The best focus hours (default 09:00–12:00) | |
| `buffer` | Minimum gap between things (default 15 minutes) | |
| **focus rounds** | Work happens in 25-minute rounds, with a 5-minute break after each. Every 4th full round of the day gets a 15-minute break instead | |
| **penalty** | "Discomfort points". Lower is better (section 3.4) | |

All the default settings are in one line of `scheduler.ts`:

```ts
export const defaults = {start:480,end:1200,buffer:15,cap:15,peak:540,peakEnd:720}
```

That means: the day runs 08:00–20:00, 15-minute buffer, effort budget 15, peak hours 09:00–12:00.

<sub>[↑ Back to contents](#contents)</sub>

---

## 3. How it works, step by step (with a real example)

We'll follow **one real day** through the planner. These are the exact results the code gives.

**The example day:**

| Task | Type | Time | Ratings | Effort | Busy-ness |
|---|---|---|---|---|---|
| CS2113 Tutorial | fixed | 10:00–11:00 | — | 3 | 4 (loud) |
| Study session | flexible, 90 min | any time 08:00–20:00 | urgency 5, importance 5, commitment 4 | 4 (hard) | 2 |
| Review slides | flexible, 45 min | **before 10:00** (08:00–10:00) | urgency 4, importance 3, commitment 3 | 2 | 1 |
| Read chapter 3 | flexible, 20 min | any time 08:00–20:00 | *not rated* | 2 | 1 |

### 3.1 Step 1: Sort the boxes

The planner separates the **fixed** events (they stay where they are) from the **flexible** tasks (to be placed). Tasks already marked **done** are skipped.

→ Fixed: CS2113 Tutorial. Flexible: Study session, Review slides, Read chapter 3.

### 3.2 Step 2: Give each task a priority number

```
priority = urgency × urgency × (importance + commitment)
```

A rating that's missing counts as **3** (the middle).

| Task | Calculation | Priority |
|---|---|---|
| Study session | 5 × 5 × (5 + 4) | **225** |
| Review slides | 4 × 4 × (3 + 3) | **96** |
| Read chapter 3 | 3 × 3 × (3 + 3) | **54** |

Urgency is multiplied by itself, so **urgent tasks win quickly**. This formula comes from the original UniEnable Java app.

### 3.3 Step 3: List every possible start time

For each flexible task, the planner tries **every start time on the quarter hour** (08:00, 08:15, 08:30…) inside its window, and keeps the ones that work:

- It must start after **now**. You can't plan into the past.
- It must **finish** inside its window and before 20:00, **including its breaks**. A 90-minute task really takes about 105–115 minutes, because of the 5- and 15-minute breaks between rounds.
- It must stay at least **15 minutes** away from fixed events.

→ Review slides can only start between 08:00 and 08:45. With its break, 45 minutes of work takes 50 minutes, and it must finish by 09:45 to keep 15 minutes before the tutorial.

### 3.4 Step 4: Count discomfort points (the penalty)

Every possible plan gets **penalty points**. Lower is better:

| Rule | Points |
|---|---|
| A **hard** task (effort 4 or 5) that is **not fully inside peak hours** (09:00–12:00) | **+3** |
| Two **loud** things (busy-ness 4 or 5) **less than 30 minutes apart** | **+10** for each pair |
| Each effort point **above the effort budget** (15) | **+5** for each point |

→ In our example, the Study session (effort 4) can't fit fully inside 09:00–12:00, because the tutorial cuts that time in two. So it gets **+3**, and that can't be avoided.

### 3.5 Step 5: Try the combinations

- **7 tasks or fewer:** the planner tries **every order** of adding the tasks, like trying every way to pack a bag. Each time it adds a task, it picks that task's start time with the **lowest penalty**.
- **More than 7 tasks:** trying everything would be too slow, so it tries **4 quick strategies**: most important first, tightest window first, longest first, and earliest window first.

### 3.6 Step 6: Pick the winner

It compares the plans with these rules, **in this order**. A later rule only matters when there's a tie on the ones before it:

1. The **highest total priority** of the tasks that fit.
2. **More tasks** fit.
3. **Fewer penalty points.**
4. **Important tasks earlier** in the day.
5. Still a tie? Sort by task id, so the **same input always gives the same answer**.

### 3.7 Step 7: Explain the answer

The planner gives back:

| Part | What it is |
|---|---|
| `slots` | the planned tasks, each with a start, an end and a **reason** |
| `missed` | tasks that didn't fit, each with a **reason**, e.g. "Not enough time left in this window." |
| `energy` | the day's total effort |
| `penalty` | the discomfort points |
| `rounds` | the 25-minute focus rounds and their breaks |
| `close` | `true` if two loud things are less than 30 minutes apart |

**The result for our example day:**

```
08:00 - 08:50 Review slides  | Priority 96
09:15 - 09:35 Read chapter 3 | Priority 54 · Peak hours · 25 min after Review slides
11:15 - 13:10 Study session  | Priority 225 · 15 min after CS2113 Tutorial
energy 11 · score 375 · penalty 3
```

All 3 tasks fit (375 = 225 + 96 + 54), with only the 3 unavoidable penalty points. ✅

<sub>[↑ Back to contents](#contents)</sub>

---

## 4. Where each step is in the code

All of it is in **`apps/mobile/src/scheduler.ts`** (about 120 lines). No screen calls it directly: the app's Plan my day screen (`apps/mobile/src/screens/PlanDayScreen.tsx`) asks the API, whose planner (`core/planner.py`) is checked against this file with the same test cases.

⚠️ The code is written in a **very short style**: one-letter names, no comments. Don't worry: use this table as a map.

| Step | Code | Short names you'll see |
|---|---|---|
| Settings | `defaults` | `p` = the settings ("prefs") |
| 2. Priority | `priority` | `a` = a task |
| Time helpers | `minute`, `time` | `m` = minutes |
| 3. Fit, breaks, buffers | `layout` | `s` = a slot (a task with a start and end), `d` = duration |
| 4. Penalty | `cost` (one slot) and `comfort` (a whole plan) | `busy` = what's already placed |
| 4. Small rules | `loud`, `peak`, `gap` | |
| 3–7. Everything together | `optimizeDay` | `candidates` = possible start times, `place`, `search`, `evaluate` |
| 7. Focus rounds | `rounds` | |

**The two parts you're most likely to change:**

```ts
// Step 2: priority. ?? 3 means "if there's no rating, use 3"
export const priority = (a:Task)=> a.score ?? (a.urgency??3)**2*((a.importance??3)+(a.commitment??3))

// Step 4: the penalty for ONE slot `a`, given what's already placed (`busy`)
const cost=(a:Slot,busy:Slot[],p:Prefs)=>
  ((a.task.energy??3)>=4&&!peak(a,p)?3:0)+                          // hard task outside peak → 3
  (loud(a)?10*busy.filter(b=>loud(b)&&gap(a,b)<30).length:0)         // loud + each loud thing < 30 min away → 10 each
```

Read `condition ? x : 0` as "if the condition is true, add x, otherwise add 0".

🤖 **Ask an AI helper to explain it:** *"Explain `apps/mobile/src/scheduler.ts` to a beginner. Go function by function, rename the one-letter variables in your explanation, and use this example day: [paste the table from section 3]."* Don't let it **rewrite** the file. Rewriting it in a nicer style is a separate job, to agree with Luke.

<sub>[↑ Back to contents](#contents)</sub>

---

## 5. Run it yourself

Instead of clicking through the app, you'll run the planner straight from the terminal. It's faster, and you see exactly what it decides.

### 5.1 Make a branch

```powershell
git checkout main
git pull upstream main
npm install
git checkout -b app/planner-practice
```

(`upstream` is Luke's repo. See [TEAMMATE_GUIDE section 2](TEAMMATE_GUIDE.md#2-get-the-code-fork-and-clone).)

### 5.2 Tell TypeScript to skip test and practice files

✅ **Already done for you.** Just look, so you know it's there.

Node runs our test and practice files directly, so the app's type check should skip them. Open `apps/mobile/tsconfig.json`. The `"exclude"` part does that:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": [
    "**/*.ts",
    "**/*.tsx"
  ],
  "exclude": [
    "node_modules",
    "**/*.test.ts",
    "scripts"
  ]
}
```

### 5.3 The two planner commands

✅ **Already done for you.** Open `apps/mobile/package.json`. Inside `"scripts"`, after `"typecheck"`, you'll find:

```json
    "test:plan": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/*.test.ts",
    "try:plan": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/try-plan.ts"
```

- `test:plan` runs every file ending in `.test.ts` in `src/`.
- `try:plan` runs your practice day.
- The `--disable-warning…` part hides a harmless yellow warning.

### 5.4 The practice day

✅ **Already there.** Open `apps/mobile/scripts/try-plan.ts`. It describes the example day from [section 3](#3-how-it-works-step-by-step-with-a-real-example), asks the planner for a plan, and prints it:

```ts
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
```

### 5.5 Run it

```powershell
cd apps/mobile
npm run try:plan
```

**✅ Check:** you see the same plan as in [section 3.7](#37-step-7-explain-the-answer): Review slides at 08:00, Read chapter 3 at 09:15, Study session at 11:15, and then the focus rounds.

### 5.6 Play with it

Change one thing in `try-plan.ts`, run `npm run try:plan` again, and **guess the result before you look**:

| Try this | What should happen |
|---|---|
| Change Read chapter 3's `duration` to `600` (10 hours) | it goes into **NOT PLANNED**, with a reason |
| Give Read chapter 3 `sensory: 5` | it moves to 08:00, further from the loud tutorial |
| Change `optimizeDay(tasks, 0)` to `optimizeDay(tasks, 9 * 60)` ("now" is 09:00) | nothing starts before 09:00, and Review slides goes into **NOT PLANNED**, because it can't finish before the tutorial any more |
| Give Study session `done: true` | it disappears from the plan |

Put everything back when you're done.

<sub>[↑ Back to contents](#contents)</sub>

---

## 6. Build your safety net (tests)

A **test** is a small piece of code that runs the planner and checks the answer. If you change something and break the planner, a test goes **red** and tells you. That's how you can change an algorithm without being scared of it.

### 6.1 Open the test file

✅ **Already there.** Open `apps/mobile/src/scheduler.test.ts`. It has 8 tests. **Read it.** You don't need to type anything:

```ts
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
```

How a test reads:
- `test('name', () => { ... })` is one test with a name that says what should be true.
- `assert.equal(actual, expected)` means "these must be the same, or the test fails".
- `assert.ok(something)` means "this must be true".
- `assert.deepEqual` compares whole lists.

### 6.2 Run the tests

```powershell
npm run test:plan
```

(Run it inside `apps/mobile`.)

**✅ Check:** `ℹ pass 8`, `ℹ fail 0` and `ℹ skipped 3`, with a green ✔ next to each of the 8 tests. The 3 skipped ones (﹣) are Exercise 1. They're switched off until [section 7](#7-exercise-1-easy-turn-must-do--today-into-ratings).

### 6.3 See a test catch a mistake (on purpose)

1. In `scheduler.ts`, change `**2` in `priority` to `**3`. Save.
2. Run `npm run test:plan`. Test 1 goes **red ✖**, and it says what it expected and what it got.
3. **Change it back** to `**2`. Run again: all green.

That red ✖ is the safety net working. 🎉

(Nothing to commit here: you put everything back.)

<sub>[↑ Back to contents](#contents)</sub>

---

## 7. Exercise 1 (easy): turn "Must do / Today" into ratings

**The problem:** the **Add a task** screen (M7) asks simple questions: *Must / Should / Nice to do* and *Today / Tomorrow / This week / Later*. But the planner needs **numbers from 1 to 5**. We need a small translator.

This exercise **adds new code** and doesn't change the planner, so it can't break anything.

Two files are **ready for you**:
- `apps/mobile/src/quickAdd.ts` is the translator. Right now it gives **3 for everything**.
- `apps/mobile/src/quickAdd.test.ts` holds 3 tests that say what the translator should do. They're **switched off**.

### 7.1 Switch on the tests and watch them fail

1. Open `apps/mobile/src/quickAdd.test.ts` and read it:

```ts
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
```

2. Near the top, change `const SKIP = true;` to `const SKIP = false;`. Save.
3. Run `npm run test:plan`.

**✅ Check:** the 3 Exercise 1 tests are **red ✖** (`ℹ fail 3`). That's right: the translator gives 3 for everything, so *Must do today* scores 54 instead of 200.

Writing the test first and watching it fail is called **test-first**. Now you know the tests can tell when the translator is wrong.

### 7.2 Write the translator

Open `apps/mobile/src/quickAdd.ts`, **delete everything in it**, and paste:

```ts
// Turns the words a student picks in "Add a task" into the 1–5 ratings the planner uses.
// The numbers are a team decision: agree them with Luke before you change them.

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
```

- `Importance` and `When` list the only allowed words. A typo gets a red underline.
- `Record<Importance, number>` means "a table with a number for every Importance word". If you forget one, TypeScript complains.

Run `npm run test:plan`. **✅ Check:** `ℹ pass 11`, `ℹ fail 0` (the 8 old tests plus 3 new ones).

### 7.3 Think about the numbers

With these numbers, **Should do today (150)** beats **Must do tomorrow (128)**. Is that right for students? There's no single correct answer. **It's a team decision.** Write the question in your pull request, and agree the numbers with Luke. If you change a number, update the tests so they describe the rule you agreed.

```powershell
npm run typecheck
git add apps/mobile
git commit -m "Planner: turn Must/Should/Nice and When into ratings"
```

<sub>[↑ Back to contents](#contents)</sub>

---

## 8. Exercise 2 (real change): keep lunch free

**The new rule:** *"Try not to plan tasks during lunch, 12:00–13:00."* This changes how the planner thinks, so you'll do it the safe way: **test first**.

### 8.1 Write the test first, and watch it fail

Add this test at the **end** of `scheduler.test.ts`:

```ts
test('9. tasks avoid the lunch break (12:00–13:00) when they can', () => {
  const email: Task = { id: 'email', name: 'Reply to emails', start: 690, end: 840, duration: 30, fixed: false, energy: 2, sensory: 1 };
  const plan = optimizeDay([email]); // its window is 11:30–14:00
  const s = plan.slots[0];
  const overlapsLunch = s.start < 780 && s.end > 720;
  assert.equal(overlapsLunch, false, `planned at ${time(s.start)}–${time(s.end)}, which is during lunch`);
});
```

The task's window is 11:30–14:00, so it *could* avoid lunch by starting at 13:00.

Run `npm run test:plan`. **✅ Check:** test 9 is **red ✖**: `planned at 11:30–12:05, which is during lunch`.

This proves two things: the planner doesn't know about lunch yet, and your test can tell.

### 8.2 Add the lunch rule: 3 small edits in `scheduler.ts`

**Edit 1: the setting.** Add `lunch` and `lunchEnd` (12:00 = 720, 13:00 = 780) to the end of `defaults`:

```ts
export const defaults = {start:480,end:1200,buffer:15,cap:15,peak:540,peakEnd:720,lunch:720,lunchEnd:780}
```

**Edit 2: a small rule** that says if a slot touches lunch. Add it on a new line **just below** the `const peak=` line:

```ts
const duringLunch=(s:Slot,p:Prefs)=>s.start<p.lunchEnd&&s.end>p.lunch
```

Read it as: "it starts before lunch ends, **and** it ends after lunch starts". That's how you check if two time ranges overlap.

**Edit 3: the penalty.** In `cost`, add a `+` at the end of the loud line and a new line under it:

```ts
const cost=(a:Slot,busy:Slot[],p:Prefs)=>
  ((a.task.energy??3)>=4&&!peak(a,p)?3:0)+
  (loud(a)?10*busy.filter(b=>loud(b)&&gap(a,b)<30).length:0)+
  (duringLunch(a,p)?4:0)
```

So a task during lunch gets **+4 discomfort points**. It's a penalty, not a ban. If there's no other time, the task still goes in.

### 8.3 Run the tests: a surprise!

Run `npm run test:plan`:
- ✔ Test 9 (lunch) is now **green**.
- ✖ **Test 3 (the example day) is now red!** It expected `11:15 Study session` and got `13:00 Study session`.

**This is the safety net doing its job.** Your new rule changed something you weren't looking at: the Study session used to run 11:15–13:10, right through lunch. Now it moves to 13:00.

### 8.4 Decide, then update the test

When an old test fails, ask: **"Is the new behaviour what we want?"**

- **Yes:** the study session should avoid lunch too. Update test 3's expected answer from `'11:15 Study session'` to `'13:00 Study session'`.
- **No:** the rule is wrong. Fix the code, not the test.

Never change a test just to make it green without thinking. Here, the answer is yes, so update test 3.

Run `npm run test:plan` again. **✅ Check:** `ℹ pass 12`, `ℹ fail 0`.

Then run `npm run try:plan`. The Study session is now at **13:00**.

### 8.5 Save it

```powershell
npm run typecheck
git add apps/mobile
git commit -m "Planner: avoid planning tasks during lunch (12:00-13:00)"
git push -u origin app/planner-practice
```

Open a pull request ([TEAMMATE_GUIDE section 6.3](TEAMMATE_GUIDE.md#63-when-its-ready-for-review-push-and-open-a-pull-request)). In the description, write the rule, how many points it gives, and **which old result changed and why** (the Study session moved to 13:00).

<sub>[↑ Back to contents](#contents)</sub>

---

## 9. The recipe for any new rule

Every future change follows the same 8 steps:

1. **Say the rule in one sentence.** *"Don't put two hard tasks back to back."*
2. **Agree it with Luke.** Is it a must (a ban) or a preference (penalty points)? How many points?
3. **Make a branch.**
4. **Write a test that fails** without the rule.
5. **Change the smallest thing:**
   - A new **setting** → `defaults`.
   - A new **preference** → a small rule plus `+ (rule ? points : 0)` in `cost`.
   - A new **must** (e.g. "never before 9:00") → change where start times are listed (`first` in `optimizeDay`), or where `layout` says no.
   - A new **reason text** → the `reason:` lines at the end of `optimizeDay`.
6. **Run all tests.** New test green? Any **old** test red? Then decide, like in [section 8.4](#84-decide-then-update-the-test).
7. **Try a real day** with `npm run try:plan`.
8. **Type check, commit, push, and open a pull request** that explains the rule and any old result that changed.

**Golden rules:**
- **Penalties, not bans,** for comfort rules, so tasks still fit on a busy day.
- **Points set the order of importance.** Right now: loud things close together (10) > lunch (4) > hard task outside peak hours (3). Think about where a new rule belongs.
- **Same input, same answer.** Never use random numbers in the planner.
- **Keep it fast.** Don't change the "7 tasks or fewer" limit, because trying every order of 10 tasks takes millions of tries.
- **On screen, use the glossary words:** Effort, not energy. Busy-ness, not sensory. **Plan my day**, not "Optimize my plan".

<sub>[↑ Back to contents](#contents)</sub>

---

## 10. Where the planner runs: in the app now, on the server later

Right now, `optimizeDay` runs **on the phone**, in `apps/mobile/src/scheduler.ts`. The team plan is to move it to **Luke's server**, behind `POST /plan`, so it can be fixed without a new app build.

That doesn't change anything in this guide. The function, its tests and the recipe all move together. When it moves:
- the **Plan my day** screen (milestone M10 in [WORKFLOW.md](WORKFLOW.md#34-week-3-28-dec--3-jan-change-tasks-plan-my-day)) calls the API instead of `optimizeDay`;
- the **reason** and **missed** texts come from the server, and the screen just shows them.

Until then, build the M10 screen with `optimizeDay` and fake tasks, like the Today screen in [M1](M1_FIRST_STEP.md).

> Note: some Figma frames still say "Optimize my plan". On screen, always write **Plan my day**.

<sub>[↑ Back to contents](#contents)</sub>

---

## 11. If something goes wrong

| You see | Fix |
|---|---|
| `Cannot find module '…/scheduler'` | The import must end in `.ts` in tests and scripts: `'./scheduler.ts'` |
| `npm run test:plan` says `Missing script` | You're not inside `apps/mobile`. Run `cd apps/mobile` first |
| `npm run typecheck` errors about `node:test` or a `.ts` import | The `"exclude"` in `tsconfig.json` was removed. Put it back ([section 5.2](#52-tell-typescript-to-skip-test-and-practice-files)) |
| A yellow `MODULE_TYPELESS_PACKAGE_JSON` warning | Harmless. The `npm run` commands hide it |
| Test 3 fails and you didn't mean to change the example day | Your change affected more than you thought. Read the expected vs actual lines, then decide ([section 8.4](#84-decide-then-update-the-test)) |
| `npm run try:plan` takes a very long time | You probably changed the search. Undo it, and ask Luke |
| The plan looks wrong but all tests pass | Great find! **Write a test** that shows the wrong answer first, then fix it |

<sub>[↑ Back to contents](#contents)</sub>
