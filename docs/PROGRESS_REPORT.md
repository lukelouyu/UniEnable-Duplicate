# UniEnable 2.0: running progress report

A live log, updated after every step. The formal record (evidence, decisions, approvals) is [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

| Milestone | Status |
|---|---|
| M0: Engineering foundation | ✅ APPROVED (16 Dec 2026) |
| M1a: App shell and accessible TabBar | ✅ APPROVED (16 Dec 2026) |
| M1b (old numbering): Today dashboard | ➡️ brought back as **M1d** |
| **New plan (auth-aligned), 16 Dec 2026** | ▶️ Step 1 (git) ✅ · Step 2 (M0 auth addendum) ✅ VERIFIED · Step 3 (M1a auth addendum) ✅ VERIFIED · Step 4 (M1b Login/Register, mock) ✅ VERIFIED · Step 5 (M1c) ⛔ BLOCKED, report written · Step 6 (M1d Today) ✅ VERIFIED · M2–M5 ✅ VERIFIED; **stopped before M6** |
| M0 auth addendum · M1a auth addendum | ⏸ PROPOSED |
| M1b Login/Register (mock) | ✅ VERIFIED, waiting for approval |
| M1c Auth API | ⛔ BLOCKED (D-C scope exception); review checkpoint proposed 30 Dec 2026 · [report](M1C_BLOCKED_REPORT.md) |
| M1d Today | ✅ VERIFIED, waiting for approval |
| M2 Talk grid · M3a Show Phrase · M3b Speech and Flip · M5 Chat | ✅ VERIFIED (mocks/local), branch `milestone-m2-talk`, uncommitted |
| M4 Phrase API | ✅ VERIFIED live (16 Dec 2026, Luke's OK), uncommitted |
| M6 Today live (guest mode) | ✅ VERIFIED guest mode, branch `milestone-m6-today-live`, uncommitted. Signed-in mode deferred (D-C exception extended) |
| M7 Add · M8 Details · M9 Delete+Undo · M10 Plan my day | ✅ VERIFIED (Jest 488/488, live API 21/21, browser journey), waiting for approval. Branch `milestone-m7-tasks`, committed. M10 local-preview gates skipped, approved by Luke 16 Dec 2026 |
| M11 Journeys · M12 Accessibility/offline · M13 Regression | ✅ VERIFIED (Jest 505/505, backend 355/355, parity 301/301, web checks), waiting for approval. Signed-in journeys BLOCKED with M1c; native and screen-reader checks NOT RUN |
| M14 Freeze and cleanup | ✅ cleanup VERIFIED (FocusTimer, Planner, expo-notifications, `apps/api` ignore line removed; deviceId.ts kept). MVP freeze acceptance PENDING |

---

## Switch to the auth-aligned plan (16 Dec 2026)

- Read `UniEnable_2.0_Claude_Master_Prompt_Auth_Aligned.md` in full (751 lines). 22 gates: M0, M1a, **M1b login/register (mock)**, **M1c auth API**, **M1d Today** (the old M1b), M2 … M14 unchanged.
- Checked the backend (`0f3d0b7`, read-only): **no auth routes, no JWT code or library**. So M1c is blocked until backend Phase 0 is built and deployed (separate authorisation).
- Proposal given in chat; nothing changed in the app. Luke answered D-A … D-F (below).

### Luke's decisions on the login/registration plan (16 Dec 2026)

Recorded as given. **No work has started on them yet**; execution waits for Luke's go-ahead.

| Decision | Luke's choice |
|---|---|
| **D-A** M0/M1a addenda | Approve the addenda; don't redo. Re-verify the provisional contract, state enum, fake service, error types and tests. |
| **D-B** Uncommitted Today work | Commit M0 + M1a first, then move the Today work onto its own branch until M1d. |
| **D-C** M1c blocked | Option (i): a recorded scope exception. M1d–M5 continue with the mock service; M1c stays BLOCKED pending backend authorisation, with a time-boxed review checkpoint. The mock sits behind the same `AuthService` interface, so M1c becomes an adapter swap. |
| **D-D** Password rules (provisional) | Minimum 8 characters; maximum ≥ 64; no forced composition rules; allow paste and password managers; one password field with a show/hide toggle (no confirm field); label everything "provisional". When the backend is built, decide between NIST's 15-character single-factor rule and 8 + planned MFA, and add breached-password screening. |
| **D-E** Web session | In-memory session now (re-sign in after reload); never localStorage. Future target: HttpOnly + Secure + SameSite=Lax cookies with CSRF protection from Django, behind the storage adapter. |
| **D-F** Account entry | A small "Account" button in the screen header, not a third tab. |

**Process conditions:**
1. At the start of M1b, run the five `unienabler-resources` lookups before designing any screen, and map each citation to a requirement and a test.
2. The M1c BLOCKED report must list the exact backend deliverables: five endpoints, JWT library, token issuance/refresh, password hashing, breached-password screening.

**Evidence Luke cited:**
- **HCI Handbook:**
  - Errors are design problems, not user failures (p.175).
  - Security burden belongs in interface design (p.674).
  - Forced complexity hurts recall; user-chosen passwords are remembered better (pp.81, 676).
- **Cook, *Assistive Technologies*:** cognitive load and memory limits (pp.390–391).
- **SG Enable Playbook:** logical navigation, simple language, reading time; calm visuals for autistic users (p.14).
- **Thoughtworks Handbook v4:** errors right after their field, feedback for all users, native widgets, ≥ 44 px targets (p.36).
- **WCAG 2.2:**
  - SC 3.3.8 Accessible Authentication: paste and password managers count as assisting mechanisms.
  - SC 3.3.7 Redundant Entry.
  - SC 3.3.3 Error Suggestion.
- **NIST SP 800-63B Rev. 4:** 15-character minimum as a sole factor, 8 as part of MFA; maximum ≥ 64; no composition rules; no expiry; breached-password screening.
- **Expo SecureStore:** Android, iOS and tvOS only; no browser support.
- **Web token storage guidance (Duende, LogRocket):** HttpOnly cookies preferred, localStorage discouraged, in-memory safe but lost on reload.

Sources (online):
- [WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html)
- [WCAG 3.3.7](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html)
- [WCAG 3.3.3](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html)
- [COGA](https://www.w3.org/TR/coga-usable/)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [Duende](https://duendesoftware.com/learn/best-practices-using-jwts-with-web-and-mobile-apps)
- [LogRocket](https://blog.logrocket.com/jwt-authentication-best-practices/)

> Note for M1b: these citations come from Luke's own lookup. Plan §5.1 still requires me to run the five `unienabler-resources` lookups myself at the start of M1b (process condition 1), and I'll record those results separately.

### Task list (auth-aligned plan)

- [x] **Go-ahead from Luke** (16 Dec 2026, with the 6-step execution order: stop after each step).
- [x] **Step 1, D-B git** ✅:
  - **Commits:**
    - `d2bd86e` on `milestone-m0-foundation` = M0 + M1a, 44 files.
    - `45f9e82` on the new `milestone-m1d-today` = the paused Today work, on top of `d2bd86e`.
  - **Before committing M0 + M1a:**
    - Restored the M1a versions of the 5 files the Today work had also changed (`App.tsx`, `TodayScreen.tsx`, `TaskCard.tsx`, `eslint.config.js`, `App.test.tsx`), recovered exactly from the session record.
    - Re-ran the full gate: exit 0, Jest **260/260** (same as M1a's final result), planner 8 pass / 3 old skips, typecheck clean, lint 0 errors / 1 old warning.
  - **Nothing lost:** a checksum backup of all 121 files was taken first. The Today branch matches it on all 120 project files; the one left out is `.claude/launch.json`, a local preview config that stays untracked on purpose.
  - **Not done:** nothing pushed or merged.
  - Working tree now: `milestone-m0-foundation`, clean apart from `.claude/`.
- [x] **Step 2, M0 addendum** ✅ VERIFIED (waiting for approval). Jest 290/290, coverage of new code 100 %, skill present. Details in DEVELOPMENT_PROGRESS.md. Built:
  - provisional `AuthService` contract, account/credential/token data shapes;
  - auth states (initialising, guest, authenticating, authenticated, refreshing, error);
  - fake login service for tests;
  - 401/403 and account-exists 409 error kinds;
  - tests and docs;
  - check the skill is available. No screens.
- [x] **Step 3, M1a addendum** ✅ VERIFIED (go-ahead from Luke 16 Dec 2026; waiting for approval). `npm run check` exit 0, Jest **313/313**; new code 100 % lines (only uncovered branches: pressed-opacity styles). Built:
  - `App.tsx`: wrapped in `ServiceProvider` (`createAppServices()`; tests pass fakes to `AppRoot`); calls `auth.restore()` once at start.
  - `guestAuthService.ts`: guest-only AuthService (sign-in/register/refresh reject "isn't ready yet"; sign-out never claims `revoked`). `appServices.ts` + `notReady.ts` (same file as the Today branch) for the other services.
  - `src/auth/screenAccess.ts`: guard seam; Today, Talk, Account are `public` and open in all 7 states (T-GUARD-01…03). `useAuthState.ts` hook.
  - `AppHeader.tsx` "Account" button (48 px) and `AccountScreen.tsx` placeholder (plain-words state, "You don't need an account", Back) (D-F).
  - `TabBar`: `current` may be `null`, so no tab claims to be open on Account (found in the browser check).
  - Tests: `screenAccess`, `guestAuthService`, `AppAuth` (restore once; Today/Talk open from guest, session and storage-error starts; email shown, tokens never).
  - Browser check (web export, keyboard): Tab → Account (48 px) → Enter opens Account; no tab selected there; no console errors.
  - Not done: focus is not moved to the Account heading on open / back to the button on Back (left for M1b's screen work).
- [x] **Step 4, M1b** ✅ VERIFIED (go-ahead from Luke 16 Dec 2026; waiting for approval). `npm run check` exit 0, Jest **337/337**; new code 100 % lines. Requirements, lookups and test map: [M1B_AUTH_REQUIREMENTS_AND_TESTS.md](M1B_AUTH_REQUIREMENTS_AND_TESTS.md).
  - **Five `unienabler-resources` lookups first** (process condition 1), each mapped to requirements and tests: HCI Handbook pp.81, 674; Cook pp.390–391; Thoughtworks pp.35–36; SG Enable p.14. Note: the Thoughtworks forms/errors checklist is on PDF **p.35** (Luke's note said p.36; the 44 px line is on p.36).
  - `mockAuthService.ts` replaces the M1a guest-only service: in-memory accounts and session only (D-E); one non-revealing sign-in message; `account-exists` on register; double tap sends once; sign-out says "on this phone" (never claims revoked).
  - `passwordRules.ts` (D-D, provisional): 8–128 characters, no composition rules, spaces count, nothing trimmed; errors say how to fix.
  - `FormFields.tsx` (labelled TextField, PasswordField with Show/Hide, BackButton); `LoginScreen.tsx`; `RegisterScreen.tsx` (one password field + hint; "Sign in instead" on account-exists); `AccountScreen.tsx` now has Sign in / Create an account / Sign out; `App.tsx` routes them and keeps the typed email between the two forms (WCAG 3.3.7). All five screens are `public` in the guard.
  - Tests: T-PW-01…05, T-MAUTH-01…08, T-LOGIN-01…07, T-REG-01…06, T-ACCT-01…03. Fixes on the way were test-side only (wait for `onDone`, not for the button to reset).
  - Browser check (web export): keyboard Tab/Enter through Account → Create an account; errors under fields with `aria-invalid`; `autocomplete` email / new-password; signed in; **localStorage, sessionStorage and cookies empty**; reload → guest; no console errors.
  - Not done: moving focus to the first error / new heading after a press (screen readers hear the alert, but focus stays on the button); Enter in a field doesn't submit; not tried with TalkBack/VoiceOver on a phone.
  - Removed: `guestAuthService.ts` and its test (replaced by the mock).
- [x] **Step 5, M1c** ⛔ BLOCKED, report: [M1C_BLOCKED_REPORT.md](M1C_BLOCKED_REPORT.md). No app code changed.
  - Re-checked `unienabler-backend` read-only: still `0f3d0b7`, clean; no auth routes, no JWT library, no auth tests (only Django's `contrib.auth` for `/admin/`). Render not checked.
  - Deliverables listed (process condition 2): five endpoints (register, login, refresh, logout, me); JWT library, issuing and rotating tokens, revocation; Bearer header + CORS; password hashing; breached-password screening; rate limits; tests; deploy.
  - D-C scope exception recorded: M1d–M5 continue on the in-memory mock.
  - New open question for Luke: what happens to a guest's device-ID tasks when they sign in.
  - Review checkpoint: Luke said to set the 30 Dec date aside for now (16 Dec 2026). No date is fixed.
- [x] **Step 6, M1d** ✅ VERIFIED (go-ahead from Luke 16 Dec 2026; waiting for approval). `npm run check` exit 0, Jest **412/412**, lint 0 errors; new and returned code 100 % lines.
  - **Today work brought back** from `milestone-m1d-today` (`45f9e82`) by copying its files into the working tree (no merge, no commit): `dates.ts`, `activityOrder.ts`, `activityText.ts`, `TaskCard.tsx`, `TodayScreen.tsx`, `mockActivityService.ts`, their tests, `M1B_REQUIREMENTS_AND_TESTS.md`. Merged by hand: `App.tsx` (uses `toIsoDate()`), `eslint.config.js`, `App.test.tsx` (heading "Today's Plan"). Its `demoServices.ts` was folded into `appServices.ts` (now `createAppServices(today)` with demo tasks); `notReady.ts` was already identical.
  - **Lint fix in the returned code** (never linted when paused): `TodayScreen`'s loader set state inside an effect. Now the answer is stored with the request it belongs to and "loading" is worked out from that; stale answers are still ignored (D8). All T-TODAY tests pass unchanged.
  - **Account status and sign-out entry:** the header shows "Guest" / "Signing in…" / "Signed in" next to the Account button; the button's screen-reader name says the same with the email ("Account, signed in as …"). Sign out is on the Account screen, two presses from Today. Tests T-AUTHUI-07, T-HDR-01, T-HDR-02.
  - Browser check (web export): Today shows the demo tasks; Tomorrow switches correctly; Account → Create an account → header "Signed in" on Today; no console errors.
  - Notes: one coverage-only run had a single intermittent test failure that two reruns didn't repeat (likely the slow first render seen in Step 3). The branch `milestone-m1d-today` is left as is; nothing committed, pushed or merged.
- [x] **M2–M5** (Luke: "Start M2 and the following", 16 Dec 2026). New branch `milestone-m2-talk` from `c3bfb15`; nothing committed. `npm run check` exit 0, Jest **464/464**, lint 0 errors.
  - **M2 Talk grid:** `PhraseCard`, `TalkScreen` (cards under Help / Talking / Breaks headings; loading, error + Try again, empty; ignores answers after leaving), `MyPhraseScreen` (1–200 characters, Group chips, Save and show, Cancel), `TalkFlow`. Phrases came from a local seed copy until M4 replaced it with the API. My phrases are kept in memory in `App` so they survive tab switches. Tests T-PHR, T-TALK, T-MYP, T-CARD-P1, T-APP-M2.
  - **M3a Show Phrase:** full sentence in `S.bigMessage`, announced once, wraps, Back to the grid, plain message for a missing/blank phrase. Tests T-SHOW-01…04.
  - **M3b Speech and Flip:** `expo-speech ~58.0.4` installed (`npx expo install`); `expoSpeechService.ts` (one phrase at a time, Stop, plain errors, unavailable platform says so). **Bug found and fixed while testing:** two Speak presses in the same instant could both start; now only the newest reaches the engine (T-ESP-07). Flip rotates the sentence 180°, Flip back undoes it; leaving the screen stops speech. Tests T-ESP-01…07, T-SPK-01…05, T-FLIP-01.
  - **M4 Phrase API:** `remotePhraseService.ts` over the existing `api.phrases()` (public, no device ID; malformed answers refused; 429/network errors passed on); Talk shows api.ts's plain words after "could not be loaded". Tests T-RPH-01…04, T-TALK-07.
    - **Live read-only check** (Luke's OK, 16 Dec 2026): one `GET https://unienabler-api.onrender.com/api/phrases` → 200, `application/json`, `access-control-allow-origin: *`; the answer passes the app's own `readItems(readPhrase)` check and equals the seed fixture exactly (9 cards, same order and words). Render's deployed commit still not checked.
    - **Switched on:** `appServices` now uses the remote service (`createAppServices(today, client = api)`). The unused local seed copy and `localPhraseService.ts` were removed (no silent fallback). T-APP-07 now checks Today sends nothing and Talk sends exactly one public `GET /api/phrases` with no `X-Device-Id`.
    - Browser: Talk loaded the nine cards from the live API (one fetch, 112 ms), no console errors.
  - **M5 Chat:** `memoryChatService.ts` (in memory only, trims, 500-character cap, clear) and `ChatScreen` (Me / Them chips, bubbles named "Me" / "Them", Send disabled when blank, Clear → "Clear the whole conversation? This can't be undone." → Yes, clear it / Keep it), reached by "Open chat" on Talk. Uses the glossary's "Me" where the Figma says "You". No HTTP (T-CHAT-06). Tests T-CHATS-01…03, T-CHAT-01…07.
  - **Lint:** the strict "new code" rules now also cover the auth, Talk and screen files (`eslint.config.js`).
  - **Browser check (web export):** nine cards in three groups, each ≥ 180 px; card → big sentence; Flip → rotated 180°; Speak → the browser's speech engine received "I need assistance." with no error; Open chat → Send → "Me: Where is the nearest lift?" shown; no browser storage, no console errors.
  - **Not verified:** real audio on a phone or speakers (no audio here); TalkBack/VoiceOver; landscape. One browser screenshot of the chat looked stale, so the chat check relies on the page's own element positions and colours.
  - Mistake on the way: two M2 files were first written into `startingkit/design/src/` by a wrong working folder; moved to `apps/mobile/src/` and the stray folders removed.
- [x] **M6, guest mode** (16 Dec 2026). Luke's decisions: (1) extend the D-C exception to M6, guest reads only, signed-in reads tested when M1c is unblocked (an exception, not verified); (2) **approved switching the app from `deviceId.ts` to the fail-closed `DeviceIdentityService`**; (3) allowed live reads and fake writes under made-up IDs only. `npm run check` exit 0, Jest **475/475**.
  - `appDeviceIdentity.ts` (AsyncStorage adapter, same key `unienabler.deviceId`); `api.ts` default client uses it. `deviceId.ts` unchanged but unused. Storage failure or a corrupt value → no task request is sent (T-DEV-04); old IDs are kept (T-DEV-02).
  - `remoteActivityService.ts`: `list()` via `GET /api/activities`; create/complete/update/delete say "isn't ready yet" until M7–M9. `createAppServices(client = api)`; demo tasks now only in tests.
  - Today: Refresh button; errors add api.ts's plain words (offline, 429, phone not identified).
  - **Live check** (fresh made-up IDs `m6-check-a-…`, `m6-check-b-…`): both empty at start; no header → 400; one fake task each → each ID saw only its own; B deleting A's task → 404; both deleted, 0 left. CORS `*`. Browser: Today sent the scoped read with the header and showed "Nothing planned for today."
  - Not verified: signed-in mode (M1c BLOCKED); a native phone (AsyncStorage on device); Render's deployed commit.
- [ ] M7 onwards: not started. M6 needs the `deviceId.ts` → `DeviceIdentityService` switch (AGENTS.md protects `deviceId.ts`) and, by the roadmap, verified account scope (M1c is BLOCKED).


## M1b: Today dashboard with mock activities (🔄 in progress)

### Log

- **Step 1 ✅ Approval recorded, scope read.** Roadmap M1b: the Today screen with **mock** activities. No live API for tasks until M6. Read M1_FIRST_STEP §7–8, the Figma "What to do next" frames, API.md, and the backend's `order=priority` rule (read only): highest score first, no score last, ties by date then start time.
- **Step 2 ✅ Requirements and decisions** in `docs/M1B_REQUIREMENTS_AND_TESTS.md`. The main ones for you to check:
  - Do next = top 3 flexible tasks not done; Schedule = fixed events; a Done section.
  - The grey line shows `Priority 225` / `No priority yet`, `Between 08:00 and 12:00` (window) and `Planned 08:05 – 08:55` (plan) as different words. No *Must do / Should do* words: no agreed mapping exists.
  - Buttons that go nowhere yet (Add activity, Optimize my plan, All activities…) are left out until their milestones.
  - Other services are "not ready" stand-ins.
- Housekeeping: removed 3 log files my earlier checks had written to the folder above the repo. Logs now go to the scratchpad.
- **Step 3 ✅ Built.** `src/dates.ts` (ranges, day names), `src/activityOrder.ts` (the API's sort/filter rules, Today sections), `src/activityText.ts` (grey line), `src/services/mockActivityService.ts` (12 made-up tasks around today), `notReady.ts`, `demoServices.ts`; `App.tsx` now wraps the app in `ServiceProvider`.
- **Step 4 ✅ Built** `TaskCard.tsx` (pressable only with `onPress`, done tick, wraps long names) and `TodayScreen.tsx` (chips, Do next, Schedule, Done, loading / error + Try again / empty, stale-answer guard).
- **Step 5 ✅ Tests:** 143/143 pass across components, screens, logic and services, including the new T-DATE, T-ORD, T-TXT, T-MOCK, T-CARD and T-TODAY tests. Fixes on the way were test-side only: icons are `aria-hidden` so lookups include hidden elements; RNTL collapses double spaces in matches; the M1a App tests now expect the title "Today's Plan".

### ⏸ PAUSED here (16 Dec 2026, at your request, 5-hour usage limit at 86 %)

To resume:
1. Run `npm run check` (lint + typecheck + all tests). It was started and **stopped before finishing**, so its result is unknown. `eslint.config.js` was just given the new files (TaskCard, dates, activityOrder, activityText), so the stricter lint rules may flag something.
2. Browser check: 8 sizes, zoom, doubled text, long names, keyboard on chips.
3. Docs: M1b section in DEVELOPMENT_PROGRESS.md, file map in `src/README.md`, then the milestone report.

Nothing is committed. M0 + M1a + M1b so far are uncommitted on `milestone-m0-foundation`.

---

## M0: Engineering foundation (✅ approved 16 Dec 2026)

- Read the master prompt; inspected the app repo and the Django backend (commit `0f3d0b7`, read-only).
- Baseline: `npm ci` ok; planner tests 8 pass / 3 pre-existing skips; typecheck ok.
- Backend on a SQLite copy: migrations clean, **355 passed**, 301 planner parity cases still identical.
- Built: `createApiClient` seam in `api.ts` (device-ID header on task/plan routes only, error kinds, Retry-After, runtime answer checks, URL checks), separate read/create/patch types, 7 service contracts + fakes, fail-closed `DeviceIdentityService`, `ServiceProvider`.
- Tooling: Jest (jest-expo) + React Native Testing Library, network blocked in tests, ESLint with the "only api.ts does HTTP" rule.
- Final gate `npm run check`: Jest **240/240**, typecheck 0 errors, lint 0 errors (1 old warning). Coverage of new code 99.6 % lines.
- Open decisions for Luke: `deviceId.ts` fail-open fallback (M6), default production API URL, `API.md` wording, backend observations B1–B5.

---

## M1a: App shell and accessible TabBar (✅ approved 16 Dec 2026)

### Log

- **Step 1 ✅ Approval recorded, guides read.** M0 marked APPROVED in DEVELOPMENT_PROGRESS.md. Read `M1_FIRST_STEP.md` §6 (tab bar) and §9 (Talk placeholder, App.tsx), design guide §9, and the `04-tasks-what-to-do-next.png` mock-up.
- **Step 2 ✅ Plan decided.**
  - Tab bar from the guide, with a filled icon + word for the open tab (not colour only).
  - Theme fix: `S.tabBar` / `S.tab` used fixed heights (82, 92×68) that would cut off 200 % text, so they are now *minimum* sizes. Same look at normal size.
  - Font failure: the guide's `if (!fontsLoaded) return null` would leave a blank app forever if the font fails, so the app falls back to the system font instead.
  - `ServiceProvider` **not mounted yet**: no real services exist and the placeholders don't need any. Deferred to M1b.
  - Arrow-key tab switching (WAI-ARIA pattern) is not planned: both tabs are reachable with Tab, and Enter/Space activates them. To confirm in the browser.
- **Step 3 ✅ Built.** `theme.ts` (min sizes), `TabBar.tsx`, Today and Talk placeholders (heading + one line, no requests), `App.tsx` (font loading with a busy spinner, falls back to the phone font on failure, safe areas on all four edges, opens on Today).
- **Step 4 ✅ Tests written and passing.**
  - `tests/components/TabBar.test.tsx` (TabBar on its own): two tabs in order, only the open one selected, a word on each tab, press calls `onChange` once with the right id, minimum sizes ≥ 48 and no fixed heights.
  - `tests/screens/App.test.tsx` (whole shell, font loader stubbed): opens on Today, Talk switches, back to Today, re-pressing the open tab changes nothing, loading screen is busy with no tabs, font failure still opens the app, no network calls.
  - Test-side fixes on the way: Jest only allows `mock…`-named variables in mock factories; the safe-area mock exports under `default`; the tablist container is deliberately not an accessible element, so the test finds it by walking up from a tab.
  - **`npm run check` exit 0:** planner 8 pass / 3 old skips; Jest **10 suites, 254/254**; typecheck 0 errors; lint 0 errors (1 old warning in FocusTimer).
- **Step 5 ✅ Browser check** (web build served locally, real key presses). Found and fixed 3 problems:
  1. Web bundle was **6.3 MB** because all ~1,500 icons were included. Importing the 2 icons one file each → **507 KB**.
  2. Browser screen readers couldn't tell which tab is open (`aria-selected` missing). Fixed.
  3. **Space** didn't press a tab (react-native-web only allows it on buttons). Fixed; Enter unchanged.
  - Then all passed: 8 screen sizes, 200 % zoom, WCAG reflow (320×256), doubled text (bar grows 82→96 px instead of cutting text), keyboard with visible focus ring.
- **Step 6 ✅ Final gate and docs.** `npm run check` exit 0: Jest **260/260**, typecheck 0, lint 0 errors. M1a code coverage 100 % lines. Wrote `docs/M1A_REQUIREMENTS_AND_TESTS.md`, M1a section in `DEVELOPMENT_PROGRESS.md`, updated file map.

### Not checked (needs a phone or simulator)

- Notch / home-indicator padding (safe areas are 0 on web).
- The phone's own large-text setting; real screen-reader speech.


- [x] **M7–M10** (Luke: "Start 7 onwards", 16 Dec 2026). ✅ VERIFIED, waiting for approval (paused once at the usage limit, then resumed). Branch `milestone-m7-tasks` from `09c7054`; nothing committed.
  - **Luke's decisions (16 Dec 2026):**
    - New task defaults: "Any time in a window" 08:00–22:00, 30 min, demand MEDIUM.
    - When → date: Today +0, Tomorrow +1, This week +6, Later +14 days.
    - Ratings: PLANNER_ALGORITHM.md §7 tables (Must 5 / Should 3 / Nice 1; Today 5, Tomorrow 4, This week 3, Later 1; commitment 3). `quickAdd.ts` filled in, its 3 tests switched on.
    - Undo: **delayed delete**. The task is hidden; DELETE is sent on Done, on another delete, on opening Plan my day, or when the Today tab is left. Undo sends nothing, so the task comes back exactly as it was.
  - **Written:**
    - `src/newTask.ts` (name rule 1–120 trimmed, When/importance options, `buildNewTask`), `src/changeErrors.ts` (certain vs uncertain failures; never resends).
    - `screens/AddTaskScreen.tsx` (M7), `screens/TaskDetailsScreen.tsx` (M8: Mark done / Activity complete / Reopen; 404 → "isn't on your list any more"), `components/ConfirmationDialog.tsx` (M9), `screens/TodayFlow.tsx` (links the screens, Undo banner, added notice), `screens/PlanDayScreen.tsx` (M10: Effort, Busy-ness warning, order with "Why", Didn't fit, Use this plan, 409 → Make a new plan, Plan saved).
    - `services/remoteActivityService.ts`: create / setCompleted / remove switched on (update stays not-ready: no edit screen in the MVP). `services/remotePlanningService.ts` (new). `appServices.ts` uses both. `TodayScreen.tsx`: "+ Add activity", "Plan my day" (Today and Tomorrow only), controlled chip, hidden tasks. `App.tsx` uses `TodayFlow`.
    - Tests: T-RACT-03…06 (POST body, PATCH `{completed}` set not toggle, DELETE + 404, update not-ready); `fakeApiClient` covers all task/plan calls; 3 old "not ready" assertions updated.
  - **Also done:** glossary fix on task cards ("Fixed" → "Set time", `activityText.ts` + 3 test files). New tests: `tests/screens/TodayFlow.test.tsx` T-FLOW-01…06 (add with defaults + notice; blank name / timeout keeps input, one POST; done → Activity complete → reopen as explicit sets; Cancel / confirm / Undo sends nothing; DELETE sent on next delete and on leaving the tab; plan reasons, 409 → Make a new plan → Plan saved) and `tests/services/remotePlanningService.test.ts` T-RPLAN-01…03.
  - **Checks:** `CI=true npm run check` **exit 0**: planner Node tests 11/11 (0 skipped; was 8 + 3 skipped); **Jest 35 suites, 488/488**; typecheck 0 errors; lint 0 errors, 1 old warning (`FocusTimer.tsx:79`).
  - **Live check** (Luke's OK, 16 Dec 2026, ~20:25 Singapore time): `https://unienabler-api.onrender.com`, two fresh made-up device IDs (`m7-check-a-…`, `m7-check-b-…`), the exact bodies `buildNewTask` makes. **21/21 PASS**:
    - M7: POST → 201, `completed: false`, server priorityScore 128 (Must + Tomorrow) and 150 (Should + Today), matching the quick-add tables; 121-character name → 400 "Name must be 1–120 characters".
    - M8: PATCH `{completed: true}` twice stays done (a set, not a toggle); `{completed: false}` reopens; completing keeps adopted planned times.
    - M10: POST /api/plan (unwrapped) placed tomorrow's task at 08:00–08:35, reason "Priority 128", Effort 3/15; generating saved nothing; adopt with changed times → 409 with the API's message; adopt of the exact plan saved plannedStart/End 08:00–08:35 and kept the 08:00–22:00 window.
    - Scope: device B saw none of A's tasks, got 404 deleting A's task and an empty plan; no device ID → 400.
    - M9: DELETE → 200 for both fake tasks, a second DELETE → 404; device A ended with 0 tasks.
    - Script kept outside the repo (scratchpad `m7-live-check.mjs`); it uses its own fetch, not the app.
  - **Finding for Luke:** the planner's day ends at **20:00** (`scheduler.ts` defaults `end: 1200`, same on the server), but quick-added tasks have a window to 22:00. So after about 19:30 a task added for *today* shows under "Didn't fit: Not enough time left in this window." (seen live at ~20:25). Options: keep it (the student still sees the task), end quick-add windows at 20:00, or change the planner's day end (Luke owns the planner). **Luke's decision (16 Dec 2026): keep it as it is.**
  - **M10 scope:** the roadmap's local-preview gates (M10a/b, scheduler.ts on the phone) were skipped; the app calls the server planner directly (same algorithm, parity-tested). **Approved by Luke, 16 Dec 2026.** Committed on `milestone-m7-tasks` (not pushed or merged).
  - **Browser check** (web export served at 127.0.0.1:8094, live API, this browser's own new device ID, one fake task):
    - Quick add → Save → list switched to Tomorrow with "Added “Browser check fake task” for Tomorrow."; server stored Nice + Tomorrow = 4² × (1 + 3) = 64 (a user click picked Nice to do; the maths is right).
    - Details → Mark done → "Activity complete" (Figma 08.3) → Reopen activity → "Status: to do".
    - The chosen chip is kept after returning from details. Plan my day is offered on Today/Tomorrow, hidden on 7 days.
    - Plan my day → "Effort · 3 of 15", "08:00 Browser check fake task, 08:00 – 08:35 · Why: Priority 64" → Use this plan → "Plan saved" → card reads "Planned 08:00 – 08:35 · Between 08:00 and 22:00".
    - Delete → dialog `role=alertdialog`, `aria-modal=true`, named by its question, focus starts on Cancel → confirm → task hidden, Undo banner; server still had 1 task → Undo → task back with its planned time.
    - Delete again → switch to Talk → server has **0 tasks** (DELETE sent on leaving the tab). No console errors.
  - **Not verified:** TalkBack/VoiceOver, native iOS/Android, landscape and largest text for the new screens; focus does not return to the Delete button after Cancel; the Undo banner has no keyboard focus move.
  - **Left to do (no decision needed, later):** separate screen tests for AddTask / TaskDetails / ConfirmationDialog edge cases (404 on details, double press), browser check of the web export (layout, keyboard, dialog focus), DEVELOPMENT_PROGRESS.md section and the milestone report. Not done: dialog focus return to the Delete button; TalkBack/VoiceOver; native runs.
