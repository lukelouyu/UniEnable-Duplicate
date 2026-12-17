# Phase C: closing the executable QA gaps · 17 Dec 2026

Approved by the owner: a fault-injection proxy and fresh emulator identities. Spec: `docs/REAL_USER_E2E.md`. Status rule: report 05. A check is PASS only on both platforms, default and maximum text, with the reader off and on. **No check can reach PASS in this environment**, because there is no iPhone and no TalkBack. Where the Android reader-off part matched the whole row, the check stays **BLOCKED** with that part recorded.

## Setup

- **Device:** Android 15 emulator `UniE_Compact_API35`, Expo Go, text 1.0, reader off, SGT, phone at 27 Jan 2027 about 07:40–08:15.
- **Server:** private Django `127.0.0.1:3001`, with the clock frozen at `2027-01-27T07:30:00+08:00`.
- **Proxy:** `tools/faultproxy.py` on `0.0.0.0:3002` forwards to Django. Each request follows rules in a JSON file, and each is logged (`evidence/proxy.log`).
  - Rule types: delay, injected status, malformed 200, dropping the response after Django commits it, and closing the socket.
  - Django code and data were not changed.
  - Metro was restarted with `EXPO_PUBLIC_API_URL=http://10.0.2.2:3002`, and the served bundle was checked.
- **Fresh identity:** `pm clear host.exp.exponent` before AC01. This also reset Expo Go's own settings.
  - Device A = `3f0a947b-…` (the earlier guest).
  - Device B = `de46fdac-…` (the fresh install).
- **Unavailable ID (AC06):** the stored `unienabler.deviceId` in the app's AsyncStorage SQLite was set to `bad id!`. This value breaks `^[A-Za-z0-9-]{8,64}$`. It was put back afterwards.
  - A first attempt with `not-a-device-id` was invalid. That value matches the format, so the app correctly used it.
  - It created one stray row, which was deleted by exact ID.
- **Scripts:** `tools/` (`dev.py` helpers, plus `c_<check>.py` for each check). Each check's screens, UI dumps and `run.log` are in `evidence/<check>/`.

## Results

| Check | Old | New | Android reader-off result | Not covered |
|---|---|---|---|---|
| AC01 | BLOCKED | BLOCKED | Fresh guest, API unreachable. Home, Plan and Talk give a plain "Can’t reach UniEnabler". Account opens and Back returns. Chat works. No auth HTTP. Reconnect → one GET 200, honest "Nothing planned for today." | Real airplane mode (Expo Go needs Metro, so only the API was cut). W welcome. iPhone, reader, max text |
| AC02 | NOT RUN | BLOCKED | Blank, `qa-c@`, `a b@example.test` and `a@@b.test` each show a plain message on submit. Input is kept and the password stays masked. A valid address clears the error. Zero network | "Spoken once" (reader). Create-account variant of each address. iPhone |
| AC03 | NOT RUN | BLOCKED | 7 characters rejected ("You have 7"). 8 registers and signs in once. Sign out → guest. `  QA-B@EXAMPLE.TEST  ` is detected as a duplicate, and "Sign in instead" keeps the email | The mock's 409 can't be seen from the UI. iPhone, reader |
| AC04 | NOT RUN | BLOCKED | Wrong password and unknown address give the identical generic message. A double-tapped correct sign-in signs in. Relaunch → guest. Device ID is the same before and after. No credentials in AsyncStorage or the Metro log | Mock 401 and the sign-in call count can't be seen. iPhone, reader |
| AC05 | BLOCKED | BLOCKED | B (phone) and A (API harness): each list holds only its own tasks. B→A and A→B PATCH and DELETE all return 404 with tasks unchanged. No foreign IDs in either preview or adoption. B adopted on the phone, A through the harness | A second physical phone (A was harness-only). iPhone, reader |
| AC06 | BLOCKED | BLOCKED | Malformed ID → "This phone could not be identified, so nothing was sent" on Home and Plan, with **zero** scoped requests. Phrases still load. The Quick add draft (name and Tomorrow) is kept. ID restored in place → the same draft saves (1 POST 201). Headerless activity GET and POST → 400. Headerless phrases → 200 | iPhone, reader |
| DP01 | BLOCKED | BLOCKED | GET ranges 27 Jan / 28 Jan / 27 Jan–2 Feb. X, Y, Z under Do next with 225 / 96 / no priority. F in Schedule. Tomorrow empty. L in the week view (below the fold). A Today response delayed 6 s arrived after switching to Tomorrow and did **not** overwrite it | W swipe variant. The reverse race (delayed Tomorrow) was inconclusive: the tap didn't register. iPhone, reader, max text |
| DP02 | BLOCKED | BLOCKED | Blank blocked ("Type a name…"). 121 characters blocked ("This name has 121"). No request for either. Double-tap Save → **1 POST**, one row: today, 08:00–22:00, 30 min, MEDIUM, score 150. Done → card under Done. Reopen → back. PATCH `completed` true then false on the same ID | iPhone, reader, max text |
| DP08 | BLOCKED | BLOCKED | Not run. adb taps vary by about 0.3 s, so the 4.9 / 5.0 / 5.1 s variants need a scripted clock | All |
| DP09 | BLOCKED | BLOCKED | Deleting Y while X is pending commits X (1 DELETE X → `{"deleted":true}`). Only Y offers Undo. Undo sends no DELETE. **Done with a rejected DELETE** (500) → plain "Couldn’t delete … It may still have worked: check your list", and Y stays on server and screen. Leaving the tab with a rejected DELETE also keeps Y, but silently, by design (`TodayFlow.tsx`) | iPhone, reader |
| DP10 | BLOCKED | BLOCKED | 429 → "Couldn’t save the activity. Too many requests…". Name, Tomorrow and Must do kept. No success shown. **No automatic resend.** One manual retry → 1 item on 28 Jan, score 128 | W Review draft. iPhone, reader |
| **DP11** | NOT RUN | **FAIL** | **Step 1 diverges:** one Save tap with the create response dropped → **two POSTs 47 ms apart → two rows** (`f9c868f7…`, `00d580fd…`), and "Added" shown with the task listed twice. Spec: one POST, never replay. **DEF-004** | — |
| DP12 | BLOCKED | BLOCKED | List GET and Plan my day each tried with a >8 s delay, a 500 and a malformed 200. Each gives a plain recoverable error ("took too long", "had a problem", "could not read"), never a false empty or false saved. Try again recovers. The late 10 s response didn't overwrite the error. No adoption, no loop. The "closed socket" variant was replayed by the transport (see DEF-004), so it doesn't simulate offline. The earlier airplane-mode run covers offline | iPhone, reader |
| DP20 | NOT RUN | BLOCKED | Adoption response dropped → **silently resent** (2 × `POST /plan/adopt` → 200). "Plan saved" is true: the server's planned times equal the preview, once each. The spec's error and reconcile path **can't be reached on Android** because of this replay | The error path (needs DEF-004 fixed or a non-replaying fault). iPhone |
| TK09 | BLOCKED | BLOCKED | Custom phrase saved. Malformed 200 → "The phrase cards could not be loaded … could not read". The custom phrase stays visible and opens. No invalid cards. Chat works. Next load: one GET 200 brings back 9 defaults plus the custom phrase, each once | Run 1 is invalid (custom not saved). Use run 2. iPhone, reader |

**New totals: 61 = 0 PASS · 1 FAIL (DP11) · 60 BLOCKED · 0 NOT RUN.**

## DEF-004 (new) · High · duplicate create from a transparent resend

- **What happens:** one Save sends two `POST /api/activities` when the first response is lost after the server committed it. The student gets a silent duplicate and the app reports success.
  - The same resend happens for `POST /api/plan/adopt`. That one is idempotent here, so it did no harm.
- **App code does not retry.** `apps/mobile/src/api.ts` sends one `fetch` per call.
- **Likely cause (hypothesis, no native log captured):** React Native's Android networking (OkHttp) retries a request when a *reused* keep-alive connection fails.
  - Consistent with this: on fresh connections (AC01) the dropped requests were **not** retried.
- **Reproduce:** start the proxy, add the rule `{"method":"POST","path":"/api/activities","action":"drop_after","times":1}`, then Quick add → Save once. Evidence: `evidence/DP11/`, `evidence/proxy.log`.
- **Fix:** needs an owner decision. Options:
  - An idempotency key, which changes `API.md` and Django, so it needs Luke's approval.
  - A client check of the list before showing success.
  - Native networking config.
- No code changed.

## Cleanup and environment

- **Deleted by exact ID:** every synthetic activity on A, B and `not-a-device-id`. All three identities now list nothing from 1 Jan to 1 Mar 2027 (`evidence/cleanup/run.log`).
- **Mock accounts:** the AC02–AC04 accounts lived only in memory and were cleared by relaunch.
- **Proxy:** stopped.
- **Metro:** restarted on the private API (`http://10.0.2.2:3001`).
- **Emulator:** SGT, text 1.0, online, server clock `07:30 SGT`.
- **Expo Go:** its data was cleared once (AC01), so its settings and history are reset.
