# UniEnable 2.0: running progress report

A live log, updated after every step. The formal record (evidence, decisions, approvals) is [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md).

| Milestone | Status |
|---|---|
| M0: Engineering foundation | ✅ APPROVED (16 Dec 2026) |
| M1a: App shell and accessible TabBar | ✅ APPROVED (16 Dec 2026) |
| M1b (old numbering): Today dashboard | ⏸ PAUSED, becomes **M1d** under the new plan |
| **New plan (auth-aligned), 16 Dec 2026** | 📋 Decisions D-A … D-F recorded; **waiting for your go-ahead to start** |
| M0 auth addendum · M1a auth addendum | ⏸ PROPOSED |
| M1b Login/Register (mock) · M1c Auth API (likely BLOCKED: no backend auth) · M1d Today | ⏸ NOT STARTED |
| M2 onwards (same scope as before) | ⏸ NOT STARTED |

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

- [ ] **Go-ahead from Luke** to start executing these decisions.
- [ ] **D-B, git (needs that go-ahead):** commit M0 + M1a; move the paused Today work to its own branch (for example `milestone-m1d-today`).
- [ ] **M0 addendum:**
  - provisional `AuthService` contract, account/credential/token data shapes;
  - auth states (initialising, guest, authenticating, authenticated, refreshing, error);
  - fake login service for tests;
  - 401/403 and account-exists 409 error kinds;
  - tests and docs;
  - check the skill is available. No screens.
- [ ] **M1a addendum:**
  - guest by default with the mock auth service in `ServiceProvider`;
  - a screen-guard seam that can never block Today or Talk;
  - a header "Account" button and placeholder screen (D-F);
  - tests, then the browser check again.
- [ ] **M1b:**
  - the five skill lookups first;
  - Login screen and its tests, then Register screen and its tests;
  - join them up with the mock;
  - D-D provisional password rules; D-E in-memory web session.
- [ ] **M1c:** report BLOCKED with the exact backend deliverables (process condition 2). Record the D-C scope exception and the review checkpoint date.
- [ ] **M1d:** bring back the Today branch; add the account status and sign-out entry; finish the full check, the browser check and the docs.
- [ ] M2 … M14 as in the plan.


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

