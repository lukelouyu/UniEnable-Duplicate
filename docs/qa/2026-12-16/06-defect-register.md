# 06 · Defect register

> **17 Dec evening · Android retest** — DEF-001 through DEF-003 verified again on Android. With the revised composer, Send stayed visible for both speakers at 1.0 and 2.0. At 2.0 reaching Back and changing speakers required scrolling. OBS-03 remains open for longer threads and unsent drafts. See the [cold-launch evidence](../2026-12-17-cold-verification/README.md). Acceptance remains at 61 BLOCKED.

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

The table preserves the baseline symptoms. Status includes the 17 Dec retest. Severity = effect on a student if shipped.

| ID | Severity | Title | Steps | Expected | Actual | Affects | Evidence | Status |
|---|---|---|---|---|---|---|---|---|
| DEF-001 | **Critical (blocks release of Plan)** | Phone can't be identified on Expo Go Android, so no task can load or save | Fresh install in Expo Go (Android 15) → Plan, or Add activity → Save | Device ID created; scoped requests sent to the API | "This phone could not be identified, so nothing was sent." Zero `/api/activities` requests reach the server | Every scoped flow: AC01 recovery, AC05/06 device halves, DP01–DP22 device halves, Home's Up next card | `S/evidence/01-cold-start.png`, `03-today-retry.png`, `06-dp02-save-result.png`, `h19-real-cold-start.png` | Fixed in the uncommitted Home build for Android Expo Go loading and saving. See the retest below. Diagnosed cause (from source, not from a captured log): the ID code reads `globalThis.crypto` (`apps/mobile/src/services/deviceIdentity.ts:66–71`), which Expo Go's Hermes doesn't provide, so ID generation throws and identity fails closed (safe failure, no wrong ID). Seen on Expo Go only; no production/dev-client build was tested. The app now supplies secure Expo bytes when Web Crypto is absent |
| DEF-002 | **High (accessibility, essential action hidden)** | Keyboard pushes the tab bar up over fields and actions | Communicate → Open chat → tap the message box (or Plan → + Add activity → tap name) | Field and Send/Save stay visible above the keyboard; tabs never cover focus (UI01) | Tab bar sits just above the keyboard and covers the field and Send/Save. Keyboard can also stay open after leaving the chat, so the tab bar covers the Talk list; taps meant for content land on tabs | UI01, TK04 (Them reply can't be sent), quick-add form, likely OBS-01 | `tk04-reopen.png`, `def002-talk-list-keyboard.png`, `s7-keyboard-up.xml (16 Dec: tabs at y 1301–1488 px, Save pushed below them)` | Fixed in the working tree. Android Expo Go retest below. Original suspected cause was Android `adjustResize` with the tab bar laid out in the resized window. Needs a physical-phone check |
| OBS-01 | Unrated (unconfirmed) | Screen changed without a matching tap during scripted scrolling | Long custom phrase → scroll to bottom → Speak → scroll up twice | Stay on the phrase | Account opened; later Quick add opened | UI03 | `tk03-top2.png`, `x2.png` | Not reproduced in 1 exact retry + 3 drags. Hypothesis only (unconfirmed): taps landing on the tab bar raised by DEF-002. Watch during manual UI03 |

## Minor observations (not defects yet)

- Talk inner screens: Android Back goes to Home, not the Talk list (accepted in the Home spec as a follow-up).
- TK08: "Keep it" is partly under the tab bar until scrolled.
- Home review minors M1–M5 are listed in the Home ledger (`.superpowers/sdd/2026-12-17-home-screen/progress.md`, git-ignored); none affects the checks above.

## 17 Dec retest

- **DEF-001**. On Android 15, Expo Go loaded the seeded list. With the keyboard down and Save scrolled into view, two quick taps produced one 201. Done and reopen each returned 200 for the same task. Independent readback found one reopened row. See report 05. Production builds remain untested.
- **DEF-002 fixed in code and verified via Fast Refresh**. TabBar hides while the software keyboard is visible and restores the selected tab on dismissal. Chat Back explicitly dismisses the keyboard. With text 1.0 and 2.0, both speakers sent messages and Quick add saved with the keyboard open. Report 05 links screenshots. Repeat on a clean bundle and physical phones.
- **OBS-02 needs planner review**. For Z with missing commitment, Today says “No priority yet” while the preview reason says “Priority 24”. Confirm how a scheduling fallback should be labelled. See rr01today.xml and rr13.xml. No score or planner code changed.

## DEF-003 · High · fixed in working tree · DP21

Original reproduction. With the Android 15 emulator in UTC, launch the real Expo Go app at Jan 26 15:59Z, then reopen at 16:00Z. Django advances from Jan 26 23:59 to Jan 27 00:00 Singapore time. **At step 2 the UTC device still shows Jan 26**, hiding four Jan 27 tasks behind an empty Today screen. Singapore time on the same emulator correctly shows Jan 27. No records were lost. The phone-local calendar calculation in apps/mobile/src/dates.ts is consistent with this behaviour.

Redacted Django trace from the second run. Times at left are host log times on Dec 17. Each request returned HTTP 200. See S/runs/zones2.log and S/evidence/rr21*.xml for the matching device clocks and screens.

| Phone zone | Simulated instant | Host time | Plan request |
|---|---|---|---|
| Singapore | 15:59Z | 13:15:09 | GET /api/activities?from=2027-01-26&to=2027-01-26&order=priority |
| Singapore | 16:00Z | 13:15:30 | GET /api/activities?from=2027-01-27&to=2027-01-27&order=priority |
| UTC | 15:59Z | 13:15:52 | GET /api/activities?from=2027-01-26&to=2027-01-26&order=priority |
| UTC | 16:00Z | 13:16:12 | GET /api/activities?from=2027-01-26&to=2027-01-26&order=priority |


### DEF-003 retest · 17 Dec

Home and Plan now derive the date from Singapore time. Home also compares activity times against the Singapore clock. Plan rechecks the date at campus midnight and on resume. Home checks at each minute boundary and ignores late responses for the previous date.

After Fast Refresh, Plan requested Jan 27 at 16:00Z in both device zones. The four seeded tasks reappeared and Home listed the 10:00 tutorial. See [the request trace](evidence/def-003/requests.txt) and report 05. Cold-start verification remains outstanding.

## Clean-launch retest · 17 Dec (latest)

| ID | Status now | Notes |
|---|---|---|
| DEF-001 | **Fixed, verified on a clean Android Expo Go launch** | Production or dev-client build and iPhone untested |
| DEF-002 | **Fixed, verified on a clean launch at text 1.0 and 2.0** | Physical phones and iPhone untested |
| DEF-003 | **Fixed, verified on a clean launch in SGT and UTC** (8 scenarios) | DP21 remainder open |
| OBS-01 | Unconfirmed | Not seen during this retest's scrolling |
| OBS-02 | **Cause found, needs owner decision** | `unienabler-backend/core/planner.py:26–29` scores missing ratings as 3 for ordering (`_or3`). The reason text (line 247) shows that value ("Priority 24" = 2²×(3+3)). The API score is `null`, so Today says "No priority yet". `apps/mobile/src/scheduler.ts:112` does the same. A labelling question only. Nothing changed |
| **OBS-03** | **New · Low · design decision** | With the keyboard open, the focused field's Send can sit behind the keyboard: at text 2.0 from the start, at 1.0 after two messages. It can always be reached by scrolling. At 2.0 an unsent draft stays in the field when switching Me/Them. Evidence: `../2026-12-17-clean-launch/evidence/b-fs10-7-blank-kbd.png`, `b-fs20-*` |

## DEF-004 · High · open · DP11 (and DP20) · 17 Dec (latest)

| Field | Value |
|---|---|
| Title | One Save creates two tasks when the create response is lost after the server commits |
| Steps | Fault proxy rule `drop_after` on `POST /api/activities` (times 1) → Plan → + Add activity → name → Save once |
| Expected | One POST. An uncertain status that explains how to verify. Never replay automatically (DP11) |
| Actual | Two POSTs 47 ms apart, both 201. Two rows (`f9c868f7…`, `00d580fd…`). "Added" shown with the task listed twice. The same silent resend happens for `POST /api/plan/adopt` (DP20), which is harmless there because adoption is idempotent |
| Cause | App code makes one `fetch` (`apps/mobile/src/api.ts`). **Hypothesis, unconfirmed (no native log):** React Native's Android OkHttp retries when a reused keep-alive connection fails. Fresh connections were not retried (AC01 run) |
| Evidence | `../2026-12-17-phase-c/evidence/DP11/`, `../2026-12-17-phase-c/evidence/proxy.log` |
| Fix | Owner decision needed. An idempotency key changes `API.md` and Django (Luke). Alternatives: client-side checks or native networking config. Not fixed |

### DEF-004 update · 17 Dec evening (latest): fixed, verified on Android

- **Fix (approved by owner):** `POST /api/activities` takes an `Idempotency-Key` header. The same key from the same phone returns the existing task with 200 and creates nothing. Backend: `core/models.py` (column plus unique constraint), migration `0005_activity_idempotency_key`, `core/api.py`, tests `tests/test_idempotency.py`. App: `apps/mobile/src/api.ts` sends a fresh key per Save (`appGenerateDeviceId`), with tests in `tests/api/apiClient.test.ts`. `API.md` documents it.
- **Tests first:** backend 3 of 5 new tests failed before the change; app 2 of 3 failed. After: backend 360 passed, app Jest 568/568, typecheck 0, lint 0, private acceptance 21/21.
- **Rerun:** `../2026-12-17-phase-c/evidence/DP11-rerun/`. Android still resent (201 then 200), the server kept **one row**, and the task was listed once.
- **Limits:** a replay after the task was deleted would make it again (keys live on the task). The transport resend itself is not stopped, so DP11 stays FAIL on its "never replay" wording until the owner rules. Not deployed to the public API.
- **Owner ruling (17 Dec, latest):** an automatic transport resend that creates nothing new is acceptable for DP11. DP11 moves FAIL → BLOCKED (Android part matched; iPhone and reader still needed). DEF-004 closed as fixed.

### OBS-03 update · 17 Dec night (latest): fixed, verified on Android

- **Cause:** the message box and Send scrolled with the messages, so they slid under the keyboard as the chat grew.
- **Fix (`ChatScreen.tsx`):** the box and Send are a footer below the messages, inside a `KeyboardAvoidingView` (`padding`). The list scrolls to the newest message when one is added. A `height` first try left the box covered on Android and was dropped.
- **Header (owner request):** the Guest/Account header is now a blue bar (white "Guest", white Account button with blue text, about 8.3:1 contrast) with 8 px below the button, so scrolled content no longer touches it (`AppHeader.tsx`).
- **Tests first:** OBS-03 ×2 in `ChatScreen.test.tsx`, T-HDR-03/04 in `AppAuth.test.tsx`. Jest 572/572; lint clean.
- **Emulator:** Send above the keyboard for 8 messages at text 1.0 and 2.0 (`../2026-12-17-phase-c/evidence/OBS03-fs10/`, `OBS03-fs20/`); header gap in `HEADER-GAP/`. No screen-reader check, so no accessibility claim.
