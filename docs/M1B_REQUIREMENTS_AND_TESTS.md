# M1b: Today dashboard with mock activities: requirements and tests

Scope: the real Today screen, fed by an **in-memory mock** activity service. The app must not
connect to the live API for tasks. That is M6.
Sources:
- the roadmap's M1b section;
- `startingkit/M1_FIRST_STEP.md` §7 (TaskCard) and §8 (Today);
- the Figma frame "06 · What to do next" (`startingkit/design/screens/mvp/04-tasks-what-to-do-next.png`);
- `API.md`;
- the backend's sort rule, `core/activities.py` `sort_items`, read only.

## Decisions (made for M1b, open to Luke's change)

| # | Decision | Why |
|---|---|---|
| D1 | **Do next** = up to 3 tasks that are flexible (have `durationMin`) and not done, in the API's `order=priority` order: highest `priorityScore` first, tasks with no score last, ties by date then start time. If more are left, a line says how many. | It's the only documented priority rule. API.md says tasks without `durationMin` are fixed events. The design shows 3 cards. |
| D2 | **Schedule** = fixed events (no `durationMin`) in the range, by date then start time. Done ones stay, marked **Done**. | Matches the design ("10:00 – 11:00 · Fixed"). |
| D3 | **Done** = finished flexible tasks, by date then start time. The section is hidden when there are none. | Completion must show somewhere, and Do next is only for what's left to do. |
| D4 | The grey line shows facts from the data: `Priority 225` or `No priority yet`; `45 min`; `Between 08:00 and 12:00` (the window); `Planned 08:05 – 08:55` (only if planned); the day (in the 7-day view); `Fixed`; `Done`. It does **not** show *Must do / Should do / Nice to do*. | The planned slot and the original window use different words, so they can't be confused. No agreed mapping from ratings back to Must/Should/Nice exists: PLANNER_ALGORITHM §7 calls it a team decision. |
| D5 | Buttons with no destination yet (Back, + Add activity, All activities, Optimize my plan, How Pomodoro works) are **left out** until their milestones. Cards can be pressed only when the screen is given `onOpenTask`; in the app, M1b gives none, so cards show no ›. | A button that does nothing confuses everyone, and screen-reader users most. |
| D6 | Ranges use the phone's local date. **Today** = today to today; **Tomorrow** = today+1 to today+1; **7 days** = today to today+6 (7 days, inclusive), matching the API's inclusive `from`/`to`. | Design chips: Today / Tomorrow / 7 days. |
| D7 | The app gets a `ServiceProvider` with demo services. Activities = a seeded in-memory mock with the API's filter and sort rules. The other services are **not-ready stand-ins** that fail with a clear message if anything calls them. | Fulfils "mock activities, no live connection" without pretending other features work. |
| D8 | If the range changes while a load is running, the older answer is ignored. | Prevents the wrong range's tasks showing (a stale response). |

## Requirements

| ID | Requirement |
|---|---|
| M1b-FR01 | Title by range: *Today's Plan*, *Tomorrow's Plan*, *Next 7 days*. |
| M1b-FR02 | Three range chips; one is selected (✓, plus the selected state); the app starts on Today. |
| M1b-FR03 | Picking a chip loads the tasks for exactly that date range (D6). |
| M1b-FR04 | Do next, per D1, numbered 1–3. |
| M1b-FR05 | Schedule, per D2. |
| M1b-FR06 | Done, per D3. Completion is shown in words, not only by colour. |
| M1b-FR07 | Card text per D4, including null `priorityScore` and planned times present or absent. |
| M1b-FR08 | Loading state; error state with a message and a **Try again** button; empty state per range. |
| M1b-FR09 | TaskCard: pressable (button, label, hint, ›) when given `onPress`; plain text otherwise. |
| M1b-NFR01 | Long names and detail lines wrap; nothing is cut off. |
| M1b-NFR02 | Accessibility: headings, chip state (native `selected`, web `aria-pressed`), the card name read with its detail, the error announced (`alert`), and the loading state `busy`. |
| M1b-NFR03 | Layout: the 8 sizes, 200 % zoom, doubled text: no overflow, overlap or hidden content. |
| M1b-NFR04 | No network: the Today screen and the app make no `fetch` calls (D7). |
| M1b-NFR05 | Regression: M1a tab behaviour unchanged. |
| M1b-NFR06 | Lint, typecheck, JSDoc; `src/` only uses services through `useServices()`. |

## Test design

**Equivalence partitions**
- **Range:** today | tomorrow | 7 days.
- **Task kind:** flexible | fixed.
- **Done:** not done | done.
- **`priorityScore`:** a number | null.
- **Planned times:** present | absent.
- **How many to do:** 0 | 1 | 3 | more than 3 (the overflow line).
- **List:** empty | one task | many tasks.
- **Load result:** pending | success | failure, then a retry that succeeds.

**Boundary values**
- **Dates:** the day before the range is out; the first and last day are in; the day after is out. For 7 days: today+6 in, today+7 out. Also across a month end and a year end.
- **Ties:** equal scores fall back to date, then start time.
- **Do next count:** exactly 3 to do (no overflow line); 4 (overflow line "1 more").
- **Names:** 1 character; 120 characters (the API maximum).

## Traceability

Tests are listed as they are written; see DEVELOPMENT_PROGRESS.md for results.

| Requirement | Tests |
|---|---|
| FR01–FR03 | T-TODAY-01…04, T-DATE-* |
| FR04 | T-ORD-*, T-TODAY-05, T-TODAY-06 |
| FR05, FR06 | T-TODAY-07, T-TODAY-08 |
| FR07 | T-TXT-* |
| FR08 | T-TODAY-09…12 |
| FR09 | T-CARD-* |
| NFR01 | T-CARD-04, browser (long names) |
| NFR02 | T-CARD-*, T-TODAY-*, browser accessibility tree |
| NFR03 | Browser geometry check |
| NFR04 | T-TODAY-13, T-APP-07 |
| NFR05 | T-APP-01…07 (updated), T-TAB-* |
| NFR06 | `npm run check` |
