# UniEnabler 2.0 — Workflow: what to build, in what order

This page tells you **which screen to start with, what comes next, and how to finish each one**. Keep it open every week.

- How to set up and code → [TEAMMATE_GUIDE.md](TEAMMATE_GUIDE.md)
- How to turn Figma into code → [startingkit/design/README.md](design/README.md)

## Contents

- [1. The goal: what we're building by 10 Jan](#1-the-goal-what-were-building-by-10-jan)
- [2. The app map: how the screens connect](#2-the-app-map-how-the-screens-connect)
- [3. The build order (milestones)](#3-the-build-order-milestones)
   - [3.1 Why start with Talk?](#31-why-start-with-talk)
   - [3.2 Week 1 (14–20 Dec): set up, learn, first win](#32-week-1-1420-dec-set-up-learn-first-win)
   - [3.3 Week 2 (21–27 Dec): real data, chat, task list](#33-week-2-2127-dec-real-data-chat-task-list)
   - [3.4 Week 3 (28 Dec – 3 Jan): change tasks, Plan my day](#34-week-3-28-dec--3-jan-change-tasks-plan-my-day)
   - [3.5 Week 4 (4–10 Jan): polish and freeze](#35-week-4-410-jan-polish-and-freeze)
- [4. The loop: how to do every milestone](#4-the-loop-how-to-do-every-milestone)
- [5. When a milestone is "done"](#5-when-a-milestone-is-done)
- [6. Your week](#6-your-week)
- [7. If we're running late](#7-if-were-running-late)
- [8. Not in the MVP (don't build these yet)](#8-not-in-the-mvp-dont-build-these-yet)
- [9. Words to use (glossary)](#9-words-to-use-glossary)

---

## 1. The goal: what we're building by 10 Jan

The **MVP** (the first working version) has only **two parts**:

| Part | What a student can do |
|---|---|
| 💬 **Talk** | Tap a phrase card to show it in big text or have the phone **speak** it. Type a chat with the person in front of them (Me / Them). |
| ✅ **Tasks (Today)** | See *what to do next*, add a task with just a name, mark it done, delete it (with Undo), and press **Plan my day** to get a suggested order. |

Everything else in Figma (Navigate, Facilities, NUSMods import, focus timer, login) is for **after** the MVP. Don't build it yet, even if it looks fun. See [section 8](#8-not-in-the-mvp-dont-build-these-yet).

<sub>[↑ Back to contents](#contents)</sub>

---

## 2. The app map: how the screens connect

This is the MVP app. Arrows show where a tap takes you. **The app opens on Home** (Figma `01 · Home`; added after M14 at the owner's request, 17 Dec 2026). Home has four tiles, **Voice conversation** and an **Up next today** card. **Plan** opens Today and **Communicate** opens Talk (the same screens as below). Navigate, Find facilities and Audio help aren't built yet: they open a "Not available yet" screen. Android Back goes to Home from Plan and Communicate.

```
                 ┌──────────────── Bottom tab bar ────────────────┐
                 │   [ Home ]      [ Plan ]      [ Communicate ]   │
                 └─────────────────────┬─────────────────────┬──────┘
                   HOME: tiles Navigate · Find facilities · Plan · Communicate,
                   [Voice conversation] → CHAT, Up next today [Details] → TASK DETAILS
                           │                     │
   ┌───────────────────────▼──────┐   ┌──────────▼──────────────────┐
   │ TODAY · Do next              │   │ TALK · All phrases          │
   │ chips: Today/Tomorrow/7 days │   │ 9 phrase cards + My phrase  │
   │ list of tasks + Schedule     │   │ [Open chat]                 │
   └──┬──────────┬──────────┬─────┘   └──┬───────────────────┬──────┘
      │          │          │            │ tap a card        │ Open chat
      │+ Add     │tap a     │Plan my     ▼                   ▼
      │activity  │task      │day       SHOW PHRASE          CHAT (Me / Them)
      ▼          ▼          ▼          big text             type a message,
   ADD TASK    TASK        PLAN MY     [Speak]              switch who's talking,
   name only   DETAILS     DAY         [Flip to show them]  Chat options → Clear
   + When      mark done   suggested    │
   + Must/     / reopen    order with   ▼
   Should/     [Delete]    reasons     SPEAKING / FLIPPED
   Nice          │           │
                 ▼           ▼
             CONFIRM      [Use this plan]
             DELETE  →    → PLAN ADOPTED
             Undo
```

Every screen except the two main ones has **‹ Back** at the top left. It returns to the screen before.

> 🗺️ **Where does this button go?** In Figma, each screen has a **Button map** frame below it (named like `S017 · Today · Do next · Button map`). It shows where **every** button on that screen leads. Check it before you build a screen's buttons.

<sub>[↑ Back to contents](#contents)</sub>

---

## 3. The build order (milestones)

Build the milestones **in this order**. Each one uses what you learned in the one before. Don't start the next milestone until the current one is ✅ merged.

### 3.1 Why start with Talk?

- Talk **doesn't save anything** and needs no login. Fewer things can go wrong.
- You get a **working, useful thing in week 1**: a card that speaks. 🎉
- It teaches everything you need later: components, lists, state, tapping, going to a new screen.

Tasks come second, because they need the API to save data, and the API is being built at the same time.

> 💾 **Where saved information lives:** everything the student saves (tasks, done, deleted, the adopted plan) is stored on **Luke's server**, through the API. **Never on the phone.** You don't have to wait for Luke: build each screen **without saving first** (fake data, changes kept in `useState`), then connect it to the API when he says the endpoint is ready. How: [TEAMMATE_GUIDE section 7.5](TEAMMATE_GUIDE.md#75-saving-always-on-lukes-server-never-on-the-phone).

### 3.2 Week 1 (14–20 Dec): set up, learn, first win

| # | Milestone | Figma (page "01 · UniEnable screens") | Picture | Data |
|---|---|---|---|---|
| **M0** | **Set up and learn.** Install, run the app and do the tutorials. (The Figma theme, font and icons are already switched on.) | — | — | — |
| **M1** | **App frame + Today screen.** Bottom tab bar with **Today** and **Talk**. The app opens on the **Today** screen, built with fake data ([tutorial](M1_FIRST_STEP.md)) | section **06**: `Today · Do next`, and the *Navigation* bar at the bottom | `mvp/04-…png` (1st phone) | fake data in the code |
| **M2** | **Talk · All phrases.** Grid of 9 phrase cards | section **03**: `Talk · All phrases` | `mvp/01-…png` (1st phone) | `phrases.json` (a local file for now) |
| **M3** | **Show phrase + Speak.** Tap a card → big text → **Speak** reads it aloud. Then add **Flip to show them** | section **03**: `Show phrase · 0`, plus the frames `Speaking 0` and `Flipped phrase 0` | `mvp/01-…png` (3rd phone) | same |

**How to do each one:**
- **M0:** [TEAMMATE_GUIDE sections 1–4](TEAMMATE_GUIDE.md#1-install-the-tools), then [design guide section 6](design/README.md#6-font-icons-and-theme-already-set-up) to see where the font, icons and theme are.
- **M1:** 👉 **Follow the step-by-step tutorial with all the code: [M1_FIRST_STEP.md](M1_FIRST_STEP.md).** In short: the starter `App.tsx` switches between Today and Talk with two plain buttons. You build the real tab bar and the Today screen, then replace `App.tsx`. Use the tab bar example in [design guide section 9](design/README.md#9-build-a-block-the-bottom-tab-bar).
- **M2:** follow [design guide section 8](design/README.md#8-build-a-block-the-phrase-card).
- **M3:** follow [TEAMMATE_GUIDE section 4.11](TEAMMATE_GUIDE.md#411-your-first-real-task-make-a-phrase-card-speak).

📷 **This week's screens:**

**M1: Today** (Figma 06 · What to do next): **1** Today · **2** Tomorrow · **3** Next seven days

![What to do next: three phone screens. 1, Today. 2, Tomorrow. 3, Next seven days.](design/screens/mvp/04-tasks-what-to-do-next.png)

🔗 **[Open in Figma: 06 · What to do next](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-50)**

**M2–M3: phrase cards and Speak (phone 2 is later)** (Figma 03 · Show or speak a phrase): **1** Choose a phrase · **2** Add a personal phrase · **3** Speak or flip the screen

![Show or speak a phrase: three phone screens. 1, Choose a phrase. 2, Add a personal phrase. 3, Speak or flip the screen.](design/screens/mvp/01-talk-show-or-speak-a-phrase.png)

🔗 **[Open in Figma: 03 · Show or speak a phrase](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-26)**

🎯 **End of week 1:** the app opens on the Today screen, and on the Talk tab, tapping "I need help" makes the phone speak.

### 3.3 Week 2 (21–27 Dec): real data, chat, task list

| # | Milestone | Figma | Picture | Data |
|---|---|---|---|---|
| **M4** | **Phrases from the API.** Replace `phrases.json` with `api.phrases()`. Add the loading and error states | same as M2 | same | `GET` phrases |
| **M5** | **Chat (Me / Them).** Type a message; switch between *Me (typing)* and *Them (speaking)*; Chat options → Clear chat | section **04**: `Talk · Me`, `Talk · Them`, `04.1 · Prepare a message`; frames `Chat options`, `Chat cleared` | `mvp/02-…png` | none: messages stay on the phone |
| **M6** | **Today with real tasks.** The Today screen from M1 now loads tasks from the API, and the chips really show today / tomorrow / 7 days | section **06**: `Today · Do next`, `Tomorrow · Do next`, `Week · Do next` | `mvp/04-…png` | `GET` tasks |

**How to do each one:**
- **M4:** follow [TEAMMATE_GUIDE section 7](TEAMMATE_GUIDE.md#7-get-data-from-the-api-link).
- **M5:** use a `TextInput` ([section 4.7](TEAMMATE_GUIDE.md#47-typing-into-a-box-a-form)) and a list of messages in state ([section 4.5](TEAMMATE_GUIDE.md#45-showing-a-list)). **Skip** the "Listen" / microphone part (section 04B in Figma). That comes after the MVP.
- **M6:** the screen already exists from M1. Replace the fake `DO_NEXT` and `SCHEDULE` lists in `TodayScreen.tsx` with data from the API, and add the loading, error and "no tasks yet" states.

📷 **This week's screens:**

**M5: chat (phones 2 and 3; phone 1 is later)** (Figma 04 · Shared conversation): **1** Voice conversation · **2** Me (typing) · **3** Them (speaking)

![Shared conversation: three phone screens. 1, Voice conversation. 2, Me (typing). 3, Them (speaking).](design/screens/mvp/02-talk-shared-conversation-me-them.png)

🔗 **[Open in Figma: 04 · Shared conversation](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-34)**

**M6: Today with real tasks (the same screen as M1)** (Figma 06 · What to do next): **1** Today · **2** Tomorrow · **3** Next seven days

![What to do next: three phone screens. 1, Today. 2, Tomorrow. 3, Next seven days.](design/screens/mvp/04-tasks-what-to-do-next.png)

🔗 **[Open in Figma: 06 · What to do next](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-50)**

🎯 **End of week 2:** the Talk tab is finished, and the Today tab shows real tasks from the server.

### 3.4 Week 3 (28 Dec – 3 Jan): change tasks, Plan my day

| # | Milestone | Figma | Picture | Data |
|---|---|---|---|---|
| **M7** | **Add a task by name.** Only the name is required. Add *When* (today / tomorrow / this week / later) and *Must / Should / Nice* | section **10**: `10.1 · Set a due date` | `mvp/05-…png` | `POST` task |
| **M8** | **Task details.** Open a task, mark it done, or reopen it | section **08**: `08.1 · View task details`, `08.3 · Reopen a completed task` | `mvp/06-…png` | `PATCH` task |
| **M9** | **Delete safely.** Confirm → delete → **Undo** (it stays until the student leaves the screen) | section **09**: `09.1 · Confirm or cancel`, `09.2 · Undo within five seconds` | `mvp/07-…png` | `DELETE` task (Undo = `POST` it again) |
| **M10** | **Plan my day.** Press **Plan my day** → suggested order with a reason for each → **Use this plan** | frames `Plan my day`, `Plan adopted`; section **21**: `21.2 · See why a task comes first` | `mvp/08-…png` | `POST` plan, `POST` plan/adopt |

- **M7–M10 save data**, so build each one in two stages: **without saving** first, then **saved through the API** when Luke's endpoint is ready ([TEAMMATE_GUIDE section 7.5](TEAMMATE_GUIDE.md#75-saving-always-on-lukes-server-never-on-the-phone)). Don't save anything on the phone.

Also this week: **switch to Luke's real API link** ([TEAMMATE_GUIDE section 7.2](TEAMMATE_GUIDE.md#72-tell-the-app-to-use-that-link)).

**Keep it small:**
- **M7:** Figma's `10.2 · Add optional details` and `10.3` are **not** in the MVP. Just the name, When and importance.
- **M8:** `08.2 · Change the duration` is **not** in the MVP.
- **M9:** Figma's frame is called "Undo within five seconds", but the newer rule is that **Undo stays until the student leaves the screen**, because screen-reader users need more time.
- **M10:** Figma's button says "Optimize my plan". Write **Plan my day** (see the [glossary](#9-words-to-use-glossary)).
- **M10:** build the screen with **fake data first**. The real `/plan` endpoint may arrive late in the week.
- **M10:** to understand how the plan is worked out, or to change the planning rules, follow [PLANNER_ALGORITHM.md](PLANNER_ALGORITHM.md). Talk to Luke first: he owns the planner.

📷 **This week's screens:**

**M7: add a task (phone 1)** (Figma 10 · Add a task by name): **1** Set a due date · **2** Add optional details · **3** Review the task

![Add a task by name: three phone screens. 1, Set a due date. 2, Add optional details. 3, Review the task.](design/screens/mvp/05-tasks-add-a-task-by-name.png)

🔗 **[Open in Figma: 10 · Add a task by name](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-82)**

**M8: task details (phones 1 and 3)** (Figma 08 · Edit or complete a task): **1** View task details · **2** Change the duration · **3** Reopen a completed task

![Edit or complete a task: three phone screens. 1, View task details. 2, Change the duration. 3, Reopen a completed task.](design/screens/mvp/06-tasks-edit-or-complete.png)

🔗 **[Open in Figma: 08 · Edit or complete a task](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-66)**

**M9: delete safely (phones 1 and 2)** (Figma 09 · Delete a task safely): **1** Confirm or cancel · **2** Undo within five seconds · **3** Recover a draft

![Delete a task safely: three phone screens. 1, Confirm or cancel. 2, Undo within five seconds. 3, Recover a draft.](design/screens/mvp/07-tasks-delete-safely.png)

🔗 **[Open in Figma: 09 · Delete a task safely](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-74)**

**M10: Plan my day (phone 2)** (Figma 21 · Review the proposed schedule): **1** Check the energy budget · **2** See why a task comes first · **3** Adjust preferences

![Review the proposed schedule: three phone screens. 1, Check the energy budget. 2, See why a task comes first. 3, Adjust preferences.](design/screens/mvp/08-plan-my-day-review-the-plan.png)

🔗 **[Open in Figma: 21 · Review the proposed schedule](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-170)**

🎯 **End of week 3:** you can add, finish, delete and plan tasks. Together, test it with 3 students.

### 3.5 Week 4 (4–10 Jan): polish and freeze

| # | Milestone | What |
|---|---|---|
| **M11** | **Accessibility pass** | Every screen: labels, roles, 48+ tap size, biggest text size, TalkBack / VoiceOver ([section 4.9](TEAMMATE_GUIDE.md#49-accessibility-required-on-every-screen)) |
| **M12** | **No-internet message** | If the API can't be reached, show *"Can't reach UniEnabler. Check your connection and try again."*, never a crash |
| **M13** | **Fix what the student test found** | Luke turns the findings into cards on the board |
| **M14** | **Share the app** | Make the Expo Go link or the APK, with Luke |

🎯 **10 Jan: MVP freeze.** After this, only bug fixes until the review.

<sub>[↑ Back to contents](#contents)</sub>

---

## 4. The loop: how to do every milestone

Every milestone goes around the same loop. Do every step, every time:

```
 ① Pick the card        ② Read           ③ Branch
 on the GitHub board ─▶ Figma frame  ─▶ git checkout main
 (move it to            + Button map     git pull upstream main
  "In progress")        + picture        git checkout -b app/<name>
                                              │
        ┌─────────────────────────────────────┘
        ▼
 ④ Build block by block   ⑤ Connect data      ⑥ Check
 with fake data first  ─▶ from the API     ─▶ spot-the-difference list
 (look → build → compare)  loading / error /   + accessibility
                           empty states        + npm run typecheck
                                                    │
        ┌───────────────────────────────────────────┘
        ▼
 ⑦ Pull request           ⑧ Review              ⑨ Done ✅
 push to your fork,    ─▶ Luke reviews;     ─▶ merged into main,
 open a PR to Luke's      you fix comments      card → "Done",
 repo, with screenshots   (move card to         show it at
                          "Review")             Thursday's demo
```

| Step | Where it's explained |
|---|---|
| ③ Branch, ⑦ PR | [TEAMMATE_GUIDE section 6](TEAMMATE_GUIDE.md#6-save-and-share-your-work) |
| ④ Build blocks | [design guide sections 3–5](design/README.md#3-open-the-design-and-learn-to-look) |
| ⑤ Data | [TEAMMATE_GUIDE section 7](TEAMMATE_GUIDE.md#7-get-data-from-the-api-link) |
| ⑥ Check | [design guide section 11](design/README.md#11-the-spot-the-difference-check) |

**One milestone = one branch = one pull request.** If a milestone feels too big, split it, e.g. *M10a the plan screen with fake data* and *M10b connect it to the API*.

<sub>[↑ Back to contents](#contents)</sub>

---

## 5. When a milestone is "done"

A milestone is **done** only when **all** of these are true:

- [ ] It matches the Figma frame marked **Ready for dev**
- [ ] It uses the words from the [glossary](#9-words-to-use-glossary), e.g. "Plan my day", not "Optimize my plan"
- [ ] Every button has a role and a label, is at least 48 tall, and works at the biggest text size
- [ ] It shows a plain message when the API can't be reached
- [ ] Anything the student saves goes to **the API**, not the phone. If saving fails, what they typed is kept
- [ ] `npm run typecheck` passes
- [ ] Luke reviewed it and it's merged into `main`

<sub>[↑ Back to contents](#contents)</sub>

---

## 6. Your week

| When | What | How long |
|---|---|---|
| **Monday** | Plan with Luke: pick this week's milestones, and check their Figma frames and endpoints are *Ready* | 30 min |
| **Every day** | One chat message: **done** · **next** · **stuck** | 2 min |
| **Thursday** | Demo on a real phone: your screens, Luke's API. Try it once with TalkBack or VoiceOver | 30–45 min |

**Stuck for more than 30 minutes?** Message Luke right away, with a screenshot. Waiting doesn't help anyone.

**Never wait for the API.** If an endpoint isn't ready, build the screen with fake data. Connect it when it's ready.

<sub>[↑ Back to contents](#contents)</sub>

---

## 7. If we're running late

Drop things **in this order** (drop the first one first):

1. The Me / Them chat (M5)
2. Plan my day (M10). Keep the task list and "Do next"
3. Undo after delete (part of M9)

**Never drop:** phrase cards with Speak (M2–M3), and adding, viewing and completing tasks (M6–M8).

<sub>[↑ Back to contents](#contents)</sub>

---

## 8. Not in the MVP (don't build these yet)

These are in Figma, but they come **after 10 Jan**. If a card for one of these appears, ask Luke first. Pictures of all of them are in the [design guide's screen gallery](design/README.md#152-after-the-mvp).

| Figma section | Feature |
|---|---|
| 00 | Welcome, login and registration |
| 01, 02 | Navigate: sensory map, routes, facility details |
| 04B, 05 | Listening with the microphone, audio instructions, spoken hints |
| 07 | Search and filter activities |
| 10.2–10.3, 08.2 | Optional task details, changing the duration |
| 11–15 | Fixed classes, flexible work, repeating classes, series |
| 16–20 | NUSMods import |
| 22–26 | Energy budget adjustments, focus timer (Pomodoro), breaks |
| 27 | Settings and Help. A simple **About** screen in Settings may be added in week 4. Ask Luke |
| 01 · Home | **Built after M14** (owner's request, 17 Dec 2026): the app now opens on Home. Its Navigate, Find facilities and Audio help actions still come later |

<sub>[↑ Back to contents](#contents)</sub>

---

## 9. Words to use (glossary)

Use **one name for one thing**, everywhere in the app. Some Figma frames still show older words. When they're different, **this table wins**.

| Thing | Write this on screen | Don't write |
|---|---|---|
| Making a suggested schedule | **Plan my day** | Optimize my plan, Your focus plan |
| Accepting it | **Use this plan** | Use plan & set reminders |
| Settings for planning | **Planning settings** | Preferences, Planning preferences |
| Task with set times | **Set time** (e.g. a class) | Fixed |
| Task you fit in anywhere | **Any time in a window** | Flexible |
| Effort rating | **Effort** (1 = easy … 5 = draining) | Energy demand, Energy budget |
| Noise / crowd rating | **Busy-ness** (1 = calm … 5 = very busy) | Sensory load |
| The two people in the chat | **Me** / **Them** | Reader / Listener |

Words like `fixed` or `energy` can stay **in the code** (variable names). This table is only about the words people **see**.

Two more rules from the design review:
- **One main button per screen.** Only the most common action is the solid blue button. Back and Cancel are plain text buttons.
- **Say it, don't just colour it.** Every state (done, loud, closed, selected…) needs a **word** or icon as well as a colour.

<sub>[↑ Back to contents](#contents)</sub>
