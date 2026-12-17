# Clean-launch retest 2 (current code, DEF-001 to DEF-004) · 17 Dec 2026 · STOPPED, INVALID AS A CLEAN LAUNCH

This run was stopped partway through. Its results **cannot count as a clean-launch retest**. Another agent edited app code during the run, and Metro pushed that change into the running app.

## Setup

- **Code:** `feature/home-screen` at `c9dd467`, plus uncommitted changes. Nothing committed.
- **Private Django:** started fresh at about 19:58, on `127.0.0.1:3001`. It used the scratchpad `qa-api.sqlite3` and a clock file set to `2027-01-27T07:30:00+08:00`. The log is at `scratchpad/cl2/django.log`.
- **Fault proxy:** on `:3002`, with no rules. Its log is at `scratchpad/cl2/proxy.log`.
- **Metro:**
  - Run from `apps/mobile` as `npx expo start --port 8081 --clear`.
  - `CI` and `EXPO_PUBLIC_VISUAL_FIXTURE` were unset, and there is no `.env.local`.
  - `EXPO_PUBLIC_API_URL` was set to `http://10.0.2.2:3002`, so the app goes through the proxy.
- **Bundle check:**
  - The bundle was 5.15 MB.
  - It contains the injected value `EXPO_PUBLIC_API_URL: "http://10.0.2.2:3002"`. No visual fixture is injected.
  - The code for each fix is present: `getRandomBytes` (14), `keyboardDidShow` and `keyboardDidHide` (4 each), `campusTimestamp` (3) and `Idempotency-Key` (2).
- **Device:**
  - Emulator `UniE_Compact_API35`, Expo Go, force-stopped and then cold-started.
  - The phone read **09:07** SGT, not 07:30, because the previous session left it there. The server clock was 07:30.
  - Text size 1.0, no screen reader.

## What invalidates it

- **Code changed mid-run:** `apps/mobile/src/screens/ChatScreen.tsx` was changed at 20:02:05, nine seconds after the cold launch began at 20:01:56.
  - Another Claude Code session (process 13068) was still active.
  - Metro then built a second full bundle and sent a one-module hot update.
  - The app reloaded itself to Home at about 20:04:47.
- **Outside requests:** something other than the app sent `GET /api/health` directly to Django at 20:04:09 and 20:04:47. Those requests did not go through the proxy.
- **Unknown build:** it is uncertain whether the first bundle includes the ChatScreen edit.

## Observed before the run stopped (indicative only)

| Step | Result | Evidence |
|---|---|---|
| Cold start Home | "Nothing else with a set time today." One `GET ?from=2027-01-27&to=2027-01-27`, which returned 200. No identity error | `evidence/A/01-cold-home` |
| Plan | "Nothing planned for today." | `A/02-plan` |
| Quick add with the keyboard open | Keyboard open, tabs hidden, Save reached after 1 scroll. One tap sent one `POST` (201) and one `GET …&order=priority` (200). "Added “CL2Save1” for Today." The keyboard was closed afterwards | `A/03-form-kbd`, `A/04-after-save` |
| Rapid double tap on Save (keyboard closed) | One POST (201) and one row | `A/05-doubletap-after` |
| Idempotency key on normal creates | Both rows have a stored key (`6eab367d…` and `5e210bbe…`) | the database rows in `A/run.log` |

The following were not reached:
- Done and reopen, the cold relaunch and the API readback.
- DEF-002 in chat, at text sizes 1.0 and 2.0.
- DEF-003, the midnight checks.
- DEF-004 with a dropped response.

## Left behind

These synthetic rows are still in the QA database:
- `CL2Save1`: `e856c96f…`
- `CL2Dbl`: `b6227062…`

The phone clock is still at 09:07. Django, the proxy and Metro started by this run are still running.
