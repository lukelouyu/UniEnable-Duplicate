# UniEnable 2.0: development progress

Roadmap: `UniEnable_2.0_Claude_Master_Prompt_Backend_Aligned.md` (kept outside the repo). One sub-milestone at a time; each needs Luke's explicit approval before the next starts.

| Milestone | Status | Approval | Branch |
|---|---|---|---|
| M0: Engineering foundation | **APPROVED** | Luke, 16 Dec 2026 ("Approve, start M1a") | `milestone-m0-foundation`, commit `d2bd86e` |
| M0 auth addendum (auth-aligned plan, D-A) | **VERIFIED**, waiting for approval | — | `milestone-m0-foundation` (uncommitted) |
| M1a: App shell and accessible TabBar | **APPROVED** | Luke, 16 Dec 2026 ("Approve, start M1b") | commit `d2bd86e` |
| M1a auth addendum | NOT STARTED | — | — |
| M1b: Login / Register (mock) | NOT STARTED | — | — |
| M1c: Auth API | ⛔ BLOCKED 16 Dec 2026, D-C scope exception; checkpoint date set aside by Luke ([report](M1C_BLOCKED_REPORT.md)) | — | — |
| M1d: Today dashboard (old M1b) | PAUSED, not verified | — | `milestone-m1d-today`, commit `45f9e82` |
| M2, M3a, M3b, M5 | ✅ VERIFIED (local/mocks), see PROGRESS_REPORT | — | — |
| M4 | ✅ VERIFIED live read-only (16 Dec 2026), see PROGRESS_REPORT | — | — |
| M6 | ✅ VERIFIED guest mode (D-C exception extended; deviceId.ts switch approved by Luke) | — | — |
| M7, M8, M9, M10 | **APPROVED** | Luke, 16 Dec 2026 ("Start M11 to M14") | `milestone-m7-tasks`, commit `139d16d` |
| M11: Cross-interface journeys | ✅ VERIFIED guest mode; signed-in journeys BLOCKED with M1c | — | `milestone-m7-tasks` (uncommitted) |
| M12: Accessibility, offline, HTTP resilience | ✅ VERIFIED on web + Jest; native and screen-reader checks NOT RUN | — | same |
| M13: Regression and release candidate | ✅ VERIFIED (no Critical/High defects) | — | same |
| M14: Freeze and legacy cleanup | ✅ cleanup VERIFIED (Luke approved removal, 16 Dec 2026); MVP freeze acceptance PENDING | — | same |

Status words: NOT STARTED · IN PROGRESS · BLOCKED · VERIFIED (all checks passed with evidence) · APPROVED (VERIFIED + Luke's approval; Claude can't approve its own work).

---

## M0: Engineering foundation (16 Dec 2026)

**Objective:** a reliable development and verification environment, without building any interface.

Requirements, acceptance criteria and test design: [M0_REQUIREMENTS_AND_TESTS.md](M0_REQUIREMENTS_AND_TESTS.md). Architecture: [ARCHITECTURE.md](ARCHITECTURE.md).

### Baseline (before any change, `main` at `31004e2`, clean tree)

| Check | Command | Exit | Result |
|---|---|---|---|
| Install | `npm ci` | 0 | 593 packages |
| Planner tests | `npm test` (then: Node runner only) | 0 | 11 tests: 8 pass, 0 fail, **3 skipped** (quick-add Exercise 1, switched off on purpose with `SKIP = true`: pre-existing) |
| Typecheck | `npm run typecheck` | 0 | no errors |
| Lint / Jest | — | — | did not exist |

Runtime: Node 24.14.0, npm 11.9.0, Expo SDK 58.1.3, React 19.3.0, React Native 0.88.2, TypeScript 6.0.3. Matches README (Node 24) and CI (`node-version: '24'`).

### Backend (`unienabler-backend`, read-only)

- Checked-out commit `0f3d0b70b3443897f2064e294556d22b2f366817`, clean tree: **the same commit as the audited archive.**
- Run on a `git archive` copy in a temp folder, with the repo's own `.venv` (Python 3.13.5, Django 5.2.20, Ninja 1.8.0, pytest 9.2.0, pytest-django 4.14.0), `DATABASE_URL` and `RENDER` unset, so settings use local SQLite. Settings don't load `.env.local`, so Neon was never reachable.

| Check | Command | Exit | Result |
|---|---|---|---|
| Migrations | `python manage.py makemigrations --check --dry-run` | 0 | No changes detected |
| Test suite | `python -m pytest -q -p no:cacheprovider -rs` | 0 | **355 passed**, 0 skipped, 2.10 s |
| Parity freshness | `node tools/make_parity_cases.mjs <current scheduler.ts>` then compare | 0 | 301 regenerated cases are **identical** (JSON-equal) to the stored `planner_cases.json`; only line endings differ |

**Not verified (no production contact in M0):** the deployed Render commit, URL, applied migrations, Neon connection, CORS preflight and live behaviour. Source-verified ≠ deployed-verified.

### Contract check: §2 of the roadmap vs backend source

Handlers (`core/api.py`), validation/serialisation (`core/activities.py`), planning (`core/plans.py`), middleware and phrase seed migration were read. All routes, status codes, field rules, device-ID regex, PATCH semantics, plan/adopt shapes, 409 messages, 413 limit and 429/Retry-After match §2. Observations (backend NOT changed; for Luke to decide):

| # | Observation | Where | Impact |
|---|---|---|---|
| B1 | A non-hashable `demand` (e.g. a list) raises `TypeError` in `payload.get("demand") not in DEMANDS` → generic **500**, not 400 | `core/activities.py` validate_activity | Client sends only typed enum values; M12 handles 500 generically |
| B2 | `Retry-After` is not in `CORS_EXPOSE_HEADERS`, so web browsers can't read it cross-origin | `config/settings.py` | App uses a bounded 60 s fallback (T-API-35) |
| B3 | Settings comment says 0 switches each rate limit off; only the overall limit works that way (write limit 0 rejects the first write) | `config/settings.py`, `core/middleware.py` | None for the app; doc/behaviour mismatch |
| B4 | PATCH reads and checks the body before the device header, so a bad body without a header gives the body error first | `core/api.py` update_activity | Tests use one fault at a time |
| B5 | Backend README lists errors as 400/404/413/500 only (409 and 429 exist) and still says it replaces `apps/api` | backend `README.md` | Docs only |

### What M0 changed

| File | Change | Why |
|---|---|---|
| `apps/mobile/src/api.ts` | Rebuilt around `createApiClient({ baseUrl, getDeviceId, fetch?, timeoutMs? })`; `api` is the default client. Same exports and function names. | Injection seam for tests; header/timeout/error/validation rules in one place |
| `apps/mobile/src/apiConfig.ts` (new) | Normalise/reject `EXPO_PUBLIC_API_URL` | M0-FR04 |
| `apps/mobile/src/apiErrors.ts` (new) | Error classes + `kind`, `status`, `retryAfterSeconds`; Retry-After parsing | M0-FR05 |
| `apps/mobile/src/apiValidation.ts` (new) | Runtime readers for every answer | M0-FR06 |
| `apps/mobile/src/types.ts` | Separate read (`Activity`), create (`NewActivity`) and patch (`ActivityChanges`) types; `priorityScore` always present; plan request types | §2.2: no planned times in create/edit types |
| `apps/mobile/src/services/contracts.ts` (new) | 7 service contracts | M0-FR08 |
| `apps/mobile/src/services/deviceIdentity.ts` (new) | Fail-closed identity service + storage interface (not used by the app yet) | M0-FR07 |
| `apps/mobile/src/services/ServiceContext.tsx` (new) | `ServiceProvider` / `useServices` (not mounted yet) | M0-FR09 |
| `apps/mobile/jest.config.js`, `jest.setup.ts` (new) | Jest Expo; only `tests/**`; network blocked; AsyncStorage mock | NFR02, NFR03 |
| `apps/mobile/eslint.config.js` (new) | Expo config + HTTP-only-in-api.ts rule + Airbnb-style rules for new code | NFR04, NFR05 |
| `apps/mobile/tests/**` (new) | 8 suites, fixtures, fakes | Test evidence |
| `apps/mobile/package.json`, root `package.json`, `package-lock.json` | devDependencies; scripts `test` (Node + Jest), `test:jest`, `test:coverage`, `lint`; root `check` = test + typecheck + lint | NFR01, NFR09 (CI runs `npm run check`, so it now lints too) |
| `apps/mobile/tsconfig.json` | Exclude only `src/**/*.test.ts` (Node-runner files), so Jest tests are typechecked | NFR05 |
| `docs/*` (new), `README.md`, `apps/mobile/src/README.md`, `apps/mobile/.env.example` | Documentation | §9 |

**Preserved, not touched:** `deviceId.ts`, `scheduler.ts`, `API.md` (protected by AGENTS.md), `App.tsx`, all screens/components, `Planner.tsx`, `FocusTimer.tsx`, `quickAdd*`, `scheduler.test.ts`, CI workflow file, the backend repo.

**Behaviour changes in `api.ts` (not a pure refactor).** No screen calls `api.ts` yet, so none is visible to students:
1. `phrases()` no longer sends `X-Device-Id` (public route; §2.3).
2. Answers are validated; a bad 2xx answer now rejects with `ApiResponseError` instead of returning unchecked data (before: non-JSON 2xx was `ApiUnavailableError`).
3. Errors carry `kind`, `status` and, for 429, `retryAfterSeconds`; timeout and offline are told apart.
4. A scoped request with no valid device ID rejects with `ApiIdentityError` and sends nothing.
5. `activities()` also accepts `order`. `Accept: application/json` is sent.
6. An invalid `EXPO_PUBLIC_API_URL` (e.g. ending in `/api`) now stops the app at start with a message saying how to fix it, instead of building wrong URLs.

New devDependencies (no runtime dependencies added): `jest` ^30.5.2, `jest-expo` ~58.0.16 (SDK-matched), `@react-native/jest-preset` ^0.88.2 (RN-matched), `@jest/globals` ^30.5.2, `@testing-library/react-native` ^14.1.1, `test-renderer` ^1.3.3, `eslint` ^9.39.5, `eslint-config-expo` ~58.0.4 (SDK-matched).

### Lint deviations (documented, not hidden)

- **Airbnb packages not used:** `eslint-config-airbnb` 19 supports ESLint ≤8 and `eslint-config-airbnb-typescript` 18 needs typescript-eslint 7; this stack is ESLint 9 flat config + typescript-eslint 8 + TS 6. Instead, Airbnb-equivalent rules are listed in `eslint.config.js` (quotes, semi, trailing commas, eqeqeq, no-param-reassign, no-nested-ternary, no-plusplus, no-console, no-explicit-any, no-non-null-assertion, ban-ts-comment, self-closing JSX, no index keys, …). Not full Airbnb conformance. Not enforced: `indent` (unreliable with TS), import ordering.
- Airbnb-style rules apply to code written from M0 on. Older prototype files (`scheduler.ts`, `Planner.tsx`, `FocusTimer.tsx`, starter screens) get Expo's rules + the HTTP rule only, to avoid rewriting Luke's code outside scope.
- `import/namespace` is off for TS files: TypeScript already checks namespace members, and the rule falsely flagged `Notifications.AndroidImportance` (a real export through `export *`).
- **ESLint 9 is end-of-life upstream** (npm deprecation notice). Kept because `eslint-plugin-react` and `eslint-plugin-import` (via eslint-config-expo 58) declare support up to ESLint 9 only. Revisit when Expo's config supports ESLint 10.

### M0 checks after the change

| Purpose | Command (repo root unless noted) | Exit | Result |
|---|---|---|---|
| Reproducible install | `npm ci` | 0 | from lockfile |
| Everything CI runs | `CI=true npm run check` | 0 | see the next three rows |
| · Planner regression (Node runner) | `npm run test:plan` | 0 | 11 tests: **8 pass, 0 fail, 3 skipped (pre-existing)** |
| · Jest (unit, contract, component) | `npm run test:jest` | 0 | **8 suites, 240 tests, 240 pass, 0 fail, 0 skipped** |
| · Typecheck (strict, now incl. `tests/`) | `npm run typecheck` | 0 | 0 errors |
| · Lint | `npm run lint` | 0 | **0 errors, 1 warning** (pre-existing: `FocusTimer.tsx:79` `react-hooks/exhaustive-deps`) |
| Coverage of new code | `npx jest --coverage` (apps/mobile) | 0 | statements 98.29 %, branches 97.11 %, functions 100 %, lines 99.62 % (Istanbul; not condition coverage). Uncovered: `api.ts:124` bad-path invariant (not reachable through the public functions); `apiValidation.ts` some per-field `return null` branches in plan sub-readers |
| HTTP boundary rule fires | temporary `src/zz_lint_probe.ts` using `fetch`, `globalThis.fetch`, `XMLHttpRequest`; `npx eslint` | 1 (expected) | 3 errors, one per form; probe file deleted |
| App still bundles | `npx expo export --platform web --output-dir <temp>` (apps/mobile) | 0 | 229 modules, 427 KB JS bundle. UI unchanged, so no visual checks needed |
| Dependency audit | `npm audit` | 1 | **25 moderate, 0 high/critical.** Baseline `main` had 6 moderate (expo/css-what/minimatch, shipped deps). The 19 new ones are all in the Jest dev-tool chain (glob/minimatch advisories). `npm audit fix --force` NOT run (forces breaking upgrades) |

Test isolation evidence: `jest.setup.ts` replaces global `fetch` and `XMLHttpRequest` before every test; T-NET-01…04 prove the default `api` client fails without reaching any server.

### Known limitations

- `DeviceIdentityService` exists and is tested, but **the app still uses `deviceId.ts`**, which on storage failure quietly uses a per-session random ID (fail-open). Switching is M6 scope and touches a protected file.
- No real storage adapter (AsyncStorage / web) for `DeviceIdentityService` yet: M6.
- `ServiceProvider` is not mounted in `App.tsx`: moved to M1b (see M1a).
- Test doubles don't repeat all server validation (stated in `tests/mocks/fakeServices.ts`).
- No live/deployed checks were run. No native (iOS/Android) runs: not needed for M0, nothing on screen changed.

### Decisions needed from Luke

1. **`deviceId.ts` fail-open fallback.** AGENTS.md says only Luke changes it. For M6, approve replacing its use with the fail-closed `DeviceIdentityService` (same storage key, so existing IDs are kept)?
2. **Default API URL.** The app falls back to the production Render URL when `EXPO_PUBLIC_API_URL` is empty (documented in README/AGENTS.md, so kept). The roadmap prefers an explicit configuration error. Keep the default for teammates, or require `.env.local`?
3. **`API.md` wording.** It says the device ID is sent "with every request"; after M0 the phrase route doesn't send it (matches the backend README). `API.md` is protected: update it?
4. **Roadmap vs team guides.** `startingkit/WORKFLOW.md` numbers milestones differently (its M0 = setup, M1 = frame + Today; M9 Undo = "POST it again"), and `TabBar.tsx`, `TaskCard.tsx`, `TodayScreen.tsx`, `TalkScreen.tsx` are STARTER files meant for teammates to build from `M1_FIRST_STEP.md`. Should Claude implement M1a/M1b, or leave them for teammates?
5. **Legacy `apps/api`** no longer exists (removed in `20430b3`), so there are no legacy API contract tests to run and M14's cleanup is mostly done; `.gitignore` still lists `apps/api/data/`.
6. Backend observations B1–B5 above: any backend change needs separate authorisation.

### Retrospective note (process, not scope)

RNTL 14 made `render` and `fireEvent` async; tests in later milestones must `await` them. TypeScript 6 no longer loads `@types/*` automatically, so tests import Jest APIs from `@jest/globals`.

**Approval:** Luke approved M0 and asked to start M1a (16 Dec 2026). That also answers decision 4: Claude builds M1a. Decisions 1–3, 5 and 6 are still open.

---

## M1a: App shell and accessible TabBar (16 Dec 2026)

Requirements, acceptance criteria, test design and traceability: [M1A_REQUIREMENTS_AND_TESTS.md](M1A_REQUIREMENTS_AND_TESTS.md).

### What M1a changed

| File | Change |
|---|---|
| `App.tsx` | Replaces the starter. Busy loading view while the font loads; **opens with the phone font if the font fails** (the guide's `return null` would leave a blank app forever); safe area on all 4 edges; opens on Today. |
| `src/components/TabBar.tsx` | Replaces the starter. `tablist` + 2 `tab`s with name and selected state; `aria-selected` for web; filled icon + background + bold word for the open tab; Space key handling (`pressOnSpace`); icons imported one file each. |
| `src/screens/TodayScreen.tsx`, `TalkScreen.tsx` | Placeholders: a heading and one line. No requests. |
| `src/theme.ts` | `S.tabBar` / `S.tab`: fixed `height` / `width` → `minHeight` / `minWidth` (same look at normal text size; grows with large text). |
| `tsconfig.json`, `jest.config.js` | Map the per-icon imports to the package's compiled types / CommonJS copies. |
| `jest.setup.ts` | Safe-area library mock (its `default` export). |
| `eslint.config.js` | `App.tsx`, `TabBar.tsx` and both screens added to the strict new-code rules. |
| `tests/components/TabBar.test.tsx`, `tests/screens/App.test.tsx` | 21 new tests (T-TAB-01…07, T-APP-01…07). |
| `apps/mobile/src/README.md`, `docs/` | File map, this section, the M1a requirements file, `PROGRESS_REPORT.md`. |
| `.claude/launch.json` | Local static server for the browser check (127.0.0.1:8093, serves the scratchpad export). Not app code. |

### Problems found and fixed during M1a

1. **Web bundle 6.3 MB.** `import { … } from 'phosphor-react-native'` pulled in every icon (3,288 modules). Per-icon imports, an official export of the package, brought it to **507 KB / 267 modules**. (M0's export was 427 KB with no icons.)
2. **Web screen readers couldn't hear which tab is open.** react-native-web ignores `accessibilityState.selected`, so `aria-selected` was `null` on both tabs. Added `aria-selected`; the browser now shows `true`/`false`. The native test renderer doesn't keep `aria-selected`, so this is verified in the browser, not in Jest.
3. **Space didn't press a tab on web.** react-native-web 0.21.4 lets Space press only `button`/`menuitem` roles (`PressResponder.js:250`). Added `pressOnSpace`; Enter is still Pressable's own, so no double press.

### M1a checks

| Check | Command / method | Exit | Result |
|---|---|---|---|
| Full gate | `CI=true npm run check` | 0 | Planner 8 pass / 3 old skips; **Jest 10 suites, 260/260**; typecheck 0 errors; lint 0 errors, 1 old warning (`FocusTimer.tsx:79`) |
| M1a coverage | `jest --coverage` (App, TabBar, screens) | 0 | 100 % statements, functions, lines; 95.45 % branches (the 0.7 opacity while a tab is held down is not covered) |
| Web build | `npx expo export --platform web` | 0 | 267 modules, 507 KB |
| 8 sizes | Browser, geometry script, static export | — | All 8 sizes: no horizontal overflow, bar inside view, content above bar, heading visible, tabs 92×68 (≥ 48), no overlap, no clipped text, `aria-selected` Today:true/Talk:false |
| Zoom | 640×400 (200 % of 1280×800), 320×256 (WCAG reflow) | — | Same checks all pass |
| Large text | 320×568, every text doubled (heading 30→60 px) | — | Bar grew 82→96 px, tabs 113×82 / 92×82, no clipping or overlap |
| Keyboard | Real key presses | — | Tab → Today → Talk with amber focus ring; Space → Talk; Shift+Tab, Enter → Today; Space on open tab → no change; no page scroll |
| Accessibility tree | Browser | — | heading "Today", tablist, tab "Today", tab "Talk" |

### Deviations and limits

- **Arrow keys** don't move between tabs (the full WAI-ARIA tabs pattern). Both tabs are reachable with Tab, and Enter and Space work. Two tabs make this a small cost; it can be added later if wanted.
- **`ServiceProvider` is not mounted yet.** No real services exist and the placeholders need none. M1b mounts it with the real activity service.
- **Safe areas are not proven.** Insets are 0 on web and in the Jest mock, so only a phone or simulator run shows the notch/home-indicator padding. **No native (iOS/Android) run was done.**
- **Large text was simulated in the browser** by doubling font sizes. The phone's own font-scale setting was not tested on a device.
- Screen reader output (VoiceOver/TalkBack/NVDA) was not listened to. The roles, names and states in the accessibility tree were checked.

**Approval:** Luke approved M1a and asked to start M1b (16 Dec 2026).

---

## M0 auth addendum (16 Dec 2026)

The plan changed to the auth-aligned roadmap (`UniEnable_2.0_Claude_Master_Prompt_Auth_Aligned.md`). Luke's decisions D-A … D-F are in PROGRESS_REPORT.md. Requirements and tests: `M0_REQUIREMENTS_AND_TESTS.md` §5.

| File | Change |
|---|---|
| `src/authTypes.ts` (new) | PROVISIONAL shapes and `AuthState` union |
| `src/services/contracts.ts` | `AuthService` contract (PROVISIONAL) |
| `src/services/ServiceContext.tsx` | `Services.auth` |
| `src/apiErrors.ts` | kinds `unauthorized`, `forbidden`, `account-exists`; `ErrorContext` ('auth' = fixed, non-revealing messages); fallback words |
| `tests/mocks/fakeAuthService.ts`, `tests/fixtures/auth.ts` (new) | test-only fake + fake accounts (`.test` domain) |
| `tests/mocks/fakeServices.ts` | adds `auth` |
| `tests/services/fakeAuthService.test.ts` (new), `tests/api/apiErrors.test.ts` | T-AUTH-01…18, T-ERR-07b/c, T-ERR-20…25; T-ERR-07 updated (behaviour change) |
| `eslint.config.js` | `authTypes.ts` under the strict rules |

| Check | Command | Exit | Result |
|---|---|---|---|
| Full gate | `CI=true npm run check` | 0 | planner 8 pass / 3 old skips; **Jest 11 suites, 290/290** (was 260); typecheck 0 errors; lint 0 errors, 1 old warning |
| Coverage | `CI=true npx jest --coverage` | 0 | all: 98.33 % statements, 97.23 % branches, 100 % functions, 99.63 % lines; `apiErrors.ts` and `src/services` 100 % on all four |
| HTTP boundary | grep `fetch(` / `XMLHttpRequest` / axios in `src/` outside `api.ts` | — | none |
| Skill | `~/.claude/skills/unienabler-resources` | — | present (SKILL.md, references, scripts, text) plus a 6-PDF library. Not run: the lookups are M1b's first step |


---

## M7–M10: Add, details, delete with Undo, Plan my day (16 Dec 2026)

MILESTONE REPORT · Milestones M7, M8, M9 (a+b), M10 · Status: VERIFIED · User approval: PENDING

1. **Scope:** Quick add (name, When, Must/Should/Nice), task details with Mark done / Reopen, delete with confirmation and Undo, Plan my day with Use this plan. Edit activity (08.2), More details (10.2–10.3) and Planning settings are not in the MVP.
2. **Decisions (Luke, 16 Dec 2026):** quick-add tasks are 08:00–22:00, 30 min, demand MEDIUM; This week +6 days, Later +14; ratings from PLANNER_ALGORITHM.md §7; Undo = delayed DELETE (sent on Done, next delete, opening Plan my day, or leaving the Today tab); keep the planner's 20:00 day end even though quick-add windows end at 22:00.
3. **Files:** new `src/newTask.ts`, `src/changeErrors.ts`, `components/ConfirmationDialog.tsx`, `screens/AddTaskScreen.tsx`, `TaskDetailsScreen.tsx`, `TodayFlow.tsx`, `PlanDayScreen.tsx`, `services/remotePlanningService.ts`; changed `quickAdd.ts` (+ its test switched on), `activityText.ts` ("Set time"), `TodayScreen.tsx`, `remoteActivityService.ts`, `appServices.ts`, `App.tsx`. Preserved: `scheduler.ts`, `deviceId.ts`, `API.md`, `api.ts`.
4. **Design:** the Today tab is a small flow component (like TalkFlow); screens get data only from services; HTTP only in api.ts. Changes are never retried; timeouts, lost connections, 5xx and unreadable answers say "It may still have worked: check your list".
5. **Backend/API:** live checks on `https://unienabler-api.onrender.com` with made-up device IDs, 21/21 pass (see PROGRESS_REPORT); fake data deleted. Render's deployed commit still not checked.
6. **Tests:** T-FLOW-01…06, T-RACT-03…06, T-RPLAN-01…03, quick-add tables 3/3. `CI=true npm run check` exit 0: planner 11/11, Jest 35 suites 488/488, typecheck 0, lint 0 errors / 1 old warning.
7. **UI/a11y:** browser journey on the web export (see PROGRESS_REPORT). Not done: native runs, screen readers, landscape, largest text on these screens, focus return after the dialog.
8. **Deviation, approved by Luke (16 Dec 2026, "Approve skipping the local preview"):** M10a/M10b (local scheduler preview, local adoption) were skipped; the app uses the server planner directly (`core/planner.py`, parity-tested with `scheduler.ts`). `scheduler.ts` is unchanged.
9. **Next:** M11 cross-interface integration testing (signed-in journeys stay blocked with M1c).


---

## M11–M14: Integration, resilience, release candidate, freeze prep (16 Dec 2026)

MILESTONE REPORT · M11, M12, M13 (M14 prepared, not done) · Status: VERIFIED, with the limits below · User approval: PENDING

Luke's instruction: "Start M11 to M14" (16 Dec 2026). Recorded as approval of M7–M10 and as the go-ahead for the four gates. Roadmap: `UniEnable_2.0_Claude_Master_Prompt_Auth_Aligned.md` §Phase 5; team guide: `startingkit/WORKFLOW.md` §3.5.

### What changed

| File | Change | Why |
|---|---|---|
| `src/apiErrors.ts` | `API_MESSAGES`: `network` is now exactly *"Can’t reach UniEnabler. Check your connection and try again."*; `timeout`, `server`, `malformed` say "UniEnabler", not "the API" | WORKFLOW M12 wording; students shouldn't see "API" |
| `tests/mocks/fakeServer.ts` (new) | In-memory stand-in for the Django API (per-device tasks, plan, adopt with 409 when tasks changed, phrases, offline and fault injection), used as `fetch` for a real `api.ts` client | M11/M12 journeys run through every app layer |
| `tests/integration/journeys.test.tsx` (new) | T-INT-01…16 | M11 journeys + M12 resilience |
| `tests/integration/a11yAudit.test.tsx` (new) | T-A11Y-01 | M12 automated accessibility pass on 15 screens |
| `tests/api/apiClient.test.ts`, `apiErrors.test.ts`, `tests/screens/TodayFlow.test.tsx` | Use `API_MESSAGES.*` instead of the old literal words | Follows the wording change |
| `.claude/launch.json` | `web-export-m12` static server for the browser check | Not app code |

Preserved: `scheduler.ts`, `deviceId.ts`, `API.md`, `api.ts`, every screen and component. No backend, Render or Neon change.

### M11 journeys (guest mode, whole app, fake server through real `api.ts`)

| ID | Journey | Checks |
|---|---|---|
| T-INT-01 | Launch → Today → Talk | No sign-in; one scoped GET with X-Device-Id, one public GET without |
| T-INT-02 | Today → Add → Save → Today | Shown after the API confirms; 1 POST; stored once |
| T-INT-03 | Details → Mark done → Today → Reopen → Today | Done section appears/disappears; PATCH `{completed:true}` then `{completed:false}` |
| T-INT-04 | Delete → Cancel → Confirm → Undo, then Delete → Done | 0 DELETE until Done, then 1; server and list agree |
| T-INT-05 | Delete → switch to Talk → back | Waiting DELETE sent on leaving; task gone |
| T-INT-06 | Plan my day → Use this plan → Return to Today | Plan saves nothing; after adopt the list shows planned times |
| T-INT-07 | Plan made → tasks change elsewhere → Use this plan | 409 shown → Make a new plan → new task included → saved |
| T-INT-08 | Offline at launch → Try again | Exact no-internet message as an alert; recovers |
| T-INT-09 | Save while offline → Save again | Typed name kept; not resent by itself; created once |
| T-INT-10 | Mark done times out | "It may still have worked: check your list"; button usable; 1 PATCH |
| T-INT-11 | Talk gets a 502 HTML page → Try again | Plain words; recovers |
| T-INT-12 | Double press on Save / Mark done / Use this plan | 1 POST, 1 PATCH, 1 adopt |
| T-INT-13 | Phone A, then phone B | B sees none of A's tasks; A's data unchanged |
| T-INT-14 | Talk → card → Speak → Stop → Flip → Back | Right sentence spoken; speech stops; back on grid |
| T-INT-15 | My phrase + chat | Works; only GET requests (nothing saved) |
| T-INT-16 | Offline Talk | Cards say offline; My phrase, Speak and chat still work |

Mutation check: removing Quick add's double-press guard makes T-INT-12 fail (restored). Journeys ran 4× in a row: 15/15 (then 17/17 with T-INT-16).

**BLOCKED with M1c (auth API doesn't exist):** guest → account binding, two devices on one account, account A → sign out → account B isolation, 401 → refresh. Device-level isolation (T-INT-13) is the nearest check available.

### M12 accessibility and resilience

| Check | Method | Result |
|---|---|---|
| Every button/tab named and ≥ 48 tall; every text box named | T-A11Y-01 walks 15 screens: Today, Quick add, Task details, Delete dialog, Activity complete, Plan my day, Plan saved, Talk, Show phrase, My phrase, Chat, Account, Sign in, Create an account | PASS, 0 problems. Mutation: Back button set to 40 → reported on 6 screens (restored) |
| No-internet message | Jest T-INT-08/09/16 + web export pointed at an unreachable address | Exact text shown as `alert` on Today and in Talk; no crash; + My phrase and Open chat stay available |
| Largest text | Web, 320×568, every text doubled | No sideways scroll, no clipped text, no control under 48 px |
| Landscape | Web, 568×320 | No sideways scroll; tab bar inside the view; content scrolls (see M12-L2) |
| Timeout, 5xx, unreadable answer, 409, offline, double press | T-INT-07…12, plus the M0 api tests (429/Retry-After, 413, 400, 404) | PASS |
| Deployed API (read-only) | `GET /api/health`, `GET /api/phrases` | 200, 200; 9 phrases |

**NOT RUN (need a phone or a person):** TalkBack/VoiceOver listening, native iOS/Android runs, phone font-scale setting, safe areas on a notch, focus return after the delete dialog, reduced motion. **Not done on purpose:** live 429/413/task-cap checks (the roadmap forbids exhausting shared production limits); Render's deployed commit is still unverified.

### M13 regression (all run 16 Dec 2026)

| Check | Command | Exit | Result |
|---|---|---|---|
| Full gate | `CI=true npm run check` | 0 | planner 11/11; **Jest 37 suites, 505/505**; typecheck 0 errors; lint 0 errors, 1 old warning (`FocusTimer.tsx:79`) |
| Coverage | `CI=true npx jest --coverage` | 0 | api.ts + services: 98.23 % statements, 96 % branches, 100 % functions, 99.5 % lines |
| Web build | `npx expo export --platform web` | 0 | 599 KB bundle |
| Backend tests | `pytest` on a `git archive` copy of `0f3d0b7`, no DATABASE_URL (SQLite) | 0 | **355 passed** |
| Migrations | `manage.py makemigrations --check --dry-run` | 0 | no changes |
| Planner parity | `node tools/make_parity_cases.mjs apps/mobile/src/scheduler.ts` (into the copy) | 0 | 301 cases, identical to the stored `planner_cases.json` |
| Boundaries | grep | — | no `fetch`/XHR/axios outside `api.ts`; one URL (`DEFAULT_API_URL`); no `console`, `any`, `@ts-ignore`; no banned glossary words on screen |

**Defects (none Critical or High):**

| ID | Severity | What | Status |
|---|---|---|---|
| M12-M1 | Medium | No-internet text didn't match WORKFLOW and said "API" | **Fixed** (this change) |
| M11-L1 | Low | The Talk grid reads the phrase cards again every time it opens (extra public GET) | Open: harmless, no data saved |
| M12-L2 | Low | Landscape on a short phone: header + tab bar leave about 145 px for content | Open: scrolls fine |
| M13-L3 | Medium (tests) | On a cold Jest cache (every CI run, after `npm ci`) the first test of a screen suite took up to 23 s, past Jest's 5 s limit | **Fixed in M14**: `testTimeout: 60000` in `jest.config.js` |
| M13-L4 | Low | `FocusTimer.tsx` and `Planner.tsx` (old prototype, post-MVP) aren't used by the app; FocusTimer writes to AsyncStorage | **Fixed in M14**: removed |

### M14 prepared (nothing removed)

The roadmap needs Luke's explicit removal approval. Legacy map:

| Item | Used by the app? | Proposal |
|---|---|---|
| `.gitignore` line `apps/api/data/` | No (`apps/api` removed in `20430b3`) | Remove the line |
| `src/FocusTimer.tsx`, `src/Planner.tsx` | No (not imported, not in the bundle) | Remove, or keep for after the MVP (focus timer is post-MVP) |
| `expo-notifications` dependency + `app.json` plugin | Only by FocusTimer | Remove with FocusTimer |
| `src/deviceId.ts` | No (replaced by `appDeviceIdentity` in M6) | Protected by AGENTS.md: Luke decides |

CI (`.github/workflows/checks.yml`) and npm scripts don't reference any legacy file. The team guide's M14 ("Share the app": Expo Go link or APK) needs Luke's Expo account and is outward-facing, so it waits for him.

### M14 cleanup done (Luke: "Remove all except deviceId", 16 Dec 2026)

| Change | Files |
|---|---|
| Removed the unused prototypes | `src/FocusTimer.tsx`, `src/Planner.tsx` (deleted) |
| Removed `expo-notifications` (only FocusTimer used it) | `apps/mobile/package.json`, `package-lock.json` (`npm uninstall`), `app.json` plugin |
| Removed the stale `apps/api/data/` line | `.gitignore` |
| Updated what pointed at them | `src/README.md` file map; `eslint.config.js` comments; `startingkit/PLANNER_ALGORITHM.md` (scheduler.ts is now checked against the server planner; no "Optimize my plan" note about Planner.tsx) |
| Jest cold-start limit (M13-L3) | `jest.config.js`: `testTimeout: 60000` |
| Kept, as asked | `src/deviceId.ts` (unused since M6; protected by AGENTS.md) |

`scheduler.ts` stays: its Node tests and the backend parity cases use it.

| Check after cleanup | Command | Exit | Result |
|---|---|---|---|
| Clean install | `npm ci` | 0 | from the updated lockfile |
| Full gate, cold Jest cache ×2 | `npx jest --clearCache`, then `CI=true npm run check` | 0, 0 | planner 11/11; Jest 37 suites 505/505; typecheck 0; **lint 0 problems** (the old warning was in FocusTimer.tsx) |
| Full gate, warm | `CI=true npm run check` | 0 | same |
| Before the timeout fix | same, cold | 1 | 1 timeout (T-TALK-01 at 15 s); per-test timings cold: T-REG-01 23.4 s, T-LOGIN-01 23.4 s, T-TALK-01 23.2 s; warm all < 1 s |
| Web build | `npx expo export --platform web` | 0 | 599 KB; no FocusTimer or expo-notifications in the bundle |
| Dependency audit | `npm audit` | 1 | 25 moderate, 0 high/critical (same as M0, dev tooling) |
| CI and scripts | read `checks.yml`, `package.json` scripts | — | nothing referred to the removed files |

Not done (needs Luke): the team guide's "Share the app" (Expo Go link or APK) needs his Expo account; MVP freeze acceptance; commit/merge.

**Next:** Luke's approval of M11–M14 and MVP freeze acceptance.

---

## Post-M14 addition: Home screen (17 Dec 2026)

Asked for directly by the project owner ("make it the default landing screen"), outside M0–M14. Design: `docs/superpowers/specs/2026-12-17-home-screen-design.md` (approved 17 Dec 2026). Plan: `docs/superpowers/plans/2026-12-17-home-screen.md`.

- The app opens on **Home** (Figma `01 · Home`): logo + UniEnable, Audio help, "What do you need to do?", tiles Navigate · Find facilities · Plan · Communicate, Voice conversation, and an **Up next today** card read from `GET /api/activities` (today only; no venue, as the API has none).
- Tab bar is now **Home · Plan · Communicate**. Plan = the Today flow, Communicate = the Talk flow, unchanged. The Account header shows on Plan and Communicate.
- Navigate, Find facilities and Audio help open an honest "Not available yet" screen. Voice conversation opens the Me/Them chat with "Listening isn't available yet".
- Android Back: closes a screen shown over the tabs; otherwise goes to Home; on Home, leaves the app.
- Large text: one tile per row from font scale 1.3; long tile and tab words hyphenate.
- DEF-001 (Expo Go Android: no `crypto`, so the phone couldn't be identified), DEF-002 (keyboard covering Chat Send / Plan Save) and DEF-003 (campus-date rollover) are fixed and verified on the Android emulator from cold launches, 17 Dec 2026 evening: `docs/qa/2026-12-17-cold-verification/README.md`. Release recommendation stays INSUFFICIENT EVIDENCE; all 61 checks remain BLOCKED (`docs/qa/2026-12-16/CURRENT-STATUS.md`).

