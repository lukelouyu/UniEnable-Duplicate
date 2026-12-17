# Real-backend inventory

Date: 17 Dec 2026. Branch: `feature/home-screen` (uncommitted working tree).
Source of the service list: `apps/mobile/src/services/appServices.ts` (`createAppServices`).
Backend routes read from `unienabler-backend/config/urls.py` (only `api/`) and `core/api.py`.

Status of this file: **step 1 only. No code was changed.**

## Backend routes that exist today (core/api.py)

| Route | Used by app service |
|---|---|
| `GET /api/health` | none (not called by the app) |
| `GET /api/activities` | activities |
| `POST /api/activities` (honours `Idempotency-Key` in this repo's source) | activities |
| `PATCH /api/activities/{id}` | activities |
| `DELETE /api/activities/{id}` | activities |
| `POST /api/plan` | planning |
| `POST /api/plan/adopt` | planning |
| `GET /api/phrases` | phrases |

There are **no** auth routes (no register / login / refresh / logout / token) and **no**
notification routes.

## One row per service

| Service | Implemented in | Reaches the real API today? | If not: what is missing, who builds it | Fake reaches a real build? |
|---|---|---|---|---|
| `activities` | `src/services/remoteActivityService.ts` → `src/api.ts` | **Yes.** `GET/POST /api/activities`, `PATCH`/`DELETE /api/activities/{id}`, with `X-Device-Id`. | Nothing missing in the app. Whether the **public** server honours `Idempotency-Key` is not yet checked (step 3). | **No.** `mockActivityService.ts` is not imported by any non-test file, and its seed titles (“Study session”, “Return library book”, “Draft lab report”, “Project meeting”) and `createMockActivityService` occur 0 times in the production bundle (proof below). |
| `phrases` | `src/services/remotePhraseService.ts` → `src/api.ts` | **Yes.** `GET /api/phrases` (public). No silent fallback to a local seed. | Nothing. | **No** fake exists for this service in `src/`. |
| `planning` | `src/services/remotePlanningService.ts` → `src/api.ts` | **Yes.** `POST /api/plan`, `POST /api/plan/adopt`. | Nothing. (`src/scheduler.ts` is the local planner used in tests/parity; not a fake service.) | **No** fake service for planning in `src/`. |
| `speech` | `src/services/expoSpeechService.ts` | **Not applicable** — on-device text-to-speech (expo-speech). Nothing is sent. | Nothing; no backend needed by design. | No. |
| `chat` | `src/services/memoryChatService.ts` | **Not applicable / by design no.** Me/Them conversation kept in memory only (M5). | Nothing, unless Luke decides chat must be saved — then he needs an endpoint. Current design says never uploaded. | No (it is the real implementation, in-memory by design). |
| `auth` | `src/services/mockAuthService.ts` (`createMockAuthService`) | **No. MOCK.** Accounts and the session live in memory; nothing is sent. **Must not be presented as working sign-in.** | Backend has no auth endpoints. **Decided 17 Dec 2026: option (i)** (`docs/AUTH_DECISION.md`). **Blocked on Luke**: he adds `/api/auth/register`, `/login`, `/refresh`, `/logout` and documents them in API.md; then the app gets `remoteAuthService`. Until then: MOCK. | **Yes — the mock ships.** `createMockAuthService` appears 2 times and its `account-exists` message 3 times in the production Android bundle. This is the app's current auth, wired in `appServices.ts:40`, not a leak — but it means a production build contains mock sign-in today. |
| `notifications` | inline in `appServices.ts` using `src/services/notReady.ts` (`throwsNotReady`) | **No. Not ready.** `show`/`dismiss` throw; `list` returns `[]`. | No backend endpoint and no on-device implementation. **Out of scope for this release** (step 2b, recorded in `docs/RELEASE_CRITERIA.md`). It has no backend route, and no screen calls it. | The not-ready stub ships (it is the wiring). It holds no fake data. |

**Visual fixture (found in step 5):** `apps/mobile/index.ts` `require`s `visual/homeReference.tsx`
(fake Home data) when `EXPO_PUBLIC_VISUAL_FIXTURE` is set. In the production bundle exported
without that variable, Expo inlines it as undefined and the branch is removed. `visualRoot`,
`homeReference`, `EXPO_PUBLIC_VISUAL_FIXTURE`, `home-error`, the fixture's venue `COM1-0208`
and its header comment all occur **0** times. **Risk:** a release build made with that variable
set would ship the fixture. Release builds must be exported without it.

Also checked: `src/deviceId.ts` / `services/appDeviceIdentity.ts` / `services/deviceIdentity.ts`
supply `X-Device-Id`; they are not services in `createAppServices`, so they have no row.

## How “fake reaches a real build?” was proved (repeatable)

Run from `apps/mobile` (Git Bash). It makes a production Android JS bundle and counts markers
of every fake in `src/` and in tests:

```sh
OUT="$TEMP/unienable-bundle"; rm -rf "$OUT"
NODE_ENV=production npx expo export --platform android --output-dir "$OUT" --no-bytecode
B=$(ls "$OUT"/_expo/static/js/android/*.js)
for p in createMockActivityService "Study session" "Return library book" "Draft lab report" \
         "Project meeting" fakeFetch createFakeClient "@testing-library" "jest.fn" \
         createMockAuthService account-exists unienabler-api.onrender.com; do
  printf '%s: ' "$p"; grep -oF "$p" "$B" | wc -l; done
```

Result on 17 Dec 2026 (bundle `index-1b23b99b…js`, 1.2 MB):

| Marker | Count | Meaning |
|---|---|---|
| `createMockActivityService` | 0 | activity mock not bundled |
| “Study session”, “Return library book”, “Draft lab report”, “Project meeting” | 0 each | activity seed not bundled |
| `fakeFetch`, `createFakeClient`, `@testing-library`, `jest.fn` | 0 each | no test fixtures bundled |
| `createMockAuthService` | 2 | **auth mock is bundled** (it is the live auth wiring) |
| `account-exists` | 3 | mock-auth message bundled |
| `unienabler-api.onrender.com` | 1 | default API is the public server |

Static check used alongside: `grep -rn "mockActivityService\|createMockAuthService" src index.ts App.tsx`
(excluding `*.test.*`) — only `appServices.ts` imports a mock, and only the auth one.

## Not verified in step 1

- ~~What the public server runs~~ **Checked in step 3 (17 Dec 2026):** health is 200, but the public
  `POST /api/activities` **ignores `Idempotency-Key`**: the same key made two tasks, and an
  invalid key was accepted. The app is fixed, but the server fix is not deployed, so duplicate
  protection is **not live**. Evidence: `docs/qa/2026-12-17-acceptance-evidence.md`.
- iOS bundle: only the Android bundle was exported. The same source is used, so the result is
  expected to match, but it was not run.
