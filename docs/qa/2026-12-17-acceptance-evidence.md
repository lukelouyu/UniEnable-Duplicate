# Acceptance evidence: 17 Dec 2026 (step 3)

These are server-side checks run without a phone. **None of them is a device pass.** They
prove the app's client and services agree with a real Django over real HTTP. They do not prove
what the student sees on screen.

## Setup (repeatable)

```sh
# Terminal 1: a private throw-away Django. Loopback only, clock frozen.
../unienabler-backend/.venv/Scripts/python.exe -u apps/mobile/acceptance/private-api/launch_private_api.py \
  --backend ../unienabler-backend --db "$TEMP/qa-api.sqlite3" --clock-file "$TEMP/qa-clock.txt" --port 3011
# Terminal 2 (apps/mobile)
QA_API_URL=http://127.0.0.1:3011 QA_CLOCK_FILE="$TEMP/qa-clock.txt" npm run test:acceptance
```

- **Backend under test:** the local working tree of `unienabler-backend` (HEAD `0f3d0b7` plus the
  **uncommitted** idempotency change: `core/api.py`, `core/models.py`, migration `0005`). This is
  not what the public server runs (see below).
- **Run results:**
  - `npm run test:acceptance`: **29 passed, 29 total** (21 in `api-checks.test.ts`, 8 in `client-checks.test.ts`).
  - `npm run typecheck`: clean.
  - `npm test`: Jest 42 suites, **570 passed**; node `test:plan` **11 passed, 0 failed**.
  - `npm run lint`: 0 errors, 0 warnings.

## A finding about the harness, now fixed

The first run on port 3001 gave **2 failures** (DP19 "start has passed" and DP21). The cause was
not the app. Another session's private server was **also listening on 127.0.0.1:3001**. Windows
allows two listeners on one port, and it answered with its own clock file. Writing garbage to
our clock file still gave 200, which proved it.

The fix is in `acceptance/harness.ts`: `requirePrivateApi()` now proves the server follows **our**
clock file. At 00:00 on 28 Jan, planning 27 Jan must be refused with 400. Otherwise the run is
BLOCKED. It was red first. A clean run on port 3011 then gave 21/21. Pointed back at 3001, the
suite now stops with `BLOCKED: … does not follow the clock file … Is another server on this
port?` instead of producing misleading failures.

The loopback-only guard is unchanged. With `QA_API_URL=https://unienabler-api.onrender.com`,
every test stops with `BLOCKED: QA_API_URL must be a private loopback server`.
`launch_private_api.py` was not edited.

## New client-half checks (`acceptance/client-checks.test.ts`)

**How faults are injected:** they go in the transport between `api.ts` and `fetch`. An injected
429, 500 or malformed 200 never reaches the server. `lost-after-commit` does reach it: the server
commits, and the answer is then dropped. Speech is stubbed in this file only (it is device-only).
Every other service is the real `createAppServices` wiring.

**How the red step went:** with the tests written and the harness not yet changed, 7 failed and
1 passed. DP13 needed no new harness support and passed honestly. Then all 8 passed.

| Check | What is now proved without a phone |
|---|---|
| AC01 | Offline first load **rejects** for both tasks and phrases, so there is never a false empty list. After reconnecting, an honest `[]` and 9 phrases. No `/auth` request. |
| TK09 | Offline loads and malformed-200 phrase loads reject with distinct errors. A retry gets the 9 real cards, including "I need assistance.". |
| DP10 | An injected 429 is `rate-limited` and nothing is saved (readback `[]`). One retry saves exactly one task. |
| DP11 | The server commits, the answer is lost, and the app reports `network`. The readback has exactly one task. Resending the same Idempotency-Key gives back the **same id**. **This holds on the local backend only** (see the public server below). |
| DP12 | Task list and plan preview: offline, timeout (300 ms test timeout; the app's 8 s default was not waited out), 500 and malformed 200 give `network`, `timeout`, `server` and `malformed-response`. None resolves. Then real data loads. |
| DP13 | Through the app's services: Today's "Do next" is X, Y, Z. Home "Up next" (`nextActivity`) is F before adopting, and X 09:00–09:25 after "Use this plan". |
| DP20 | The adopt answer is lost after the server saves. The app rejects, so it shows no success, and a refresh shows exactly the previewed times. |

**Already covered by the API half (`api-checks.test.ts`, passing):** AC01, AC05, AC06, TK01, DP01,
DP02, DP09, DP10, DP13, DP14, DP17, DP18, DP19 (×2), DP21, DP22.

## Not proved here, and why

| Checks | Reason |
|---|---|
| UI01–UI03, and the screen half of every check above | These are screen behaviours: reader order, text size, keyboard, layout. They need a device. Not simulated. |
| AC02–AC04 | Sign-in is a mock with no server (`docs/AUTH_DECISION.md`, option (i), blocked on Luke). There is nothing real to test. |
| TK02–TK08 | Custom phrases, speech, microphone and chat are on the device and in memory only. No HTTP is involved. |
| DP03–DP08, DP15, DP16 | DP03–DP08 are marked W or need screen flows (Build undo, series edits, search). **DP15 and DP16 were not attempted in this step.** Whether their API half exists still needs checking. |
| NA01–NA06, NS01–NS10, FT01–FT05 | These features are not built. |

## Public server: what it actually runs (17 Dec 2026)

| Probe | Result |
|---|---|
| `GET https://unienabler-api.onrender.com/api/health` | `200 {"ok": true}`. It reports no version or commit, so the deployed build can't be named from it. |
| Two `POST /api/activities` requests with the **same** `Idempotency-Key`, on a fresh throw-away device ID | **Two different tasks** were created (`3f7db044…` and `dbad54fb…`). |
| `POST` with an invalid key `x` (the local server answers 400) | **201**: the key is ignored. |
| Cleanup | All 3 probe tasks were deleted (200 each). The device's list is `{"items": []}`. |

**Verdict: the app is fixed, but the fix is not deployed on the server.** Duplicate protection
is **not live**. The backend change is uncommitted in Luke's repo and has not been deployed.

**Ask Luke:** "Can you review, commit and deploy the Idempotency-Key change (`core/api.py`,
`core/models.py`, migration `0005_activity_idempotency_key`, `tests/test_idempotency.py`)? And
could `/api/health` return the deployed commit, so we can tell which build is live?"
