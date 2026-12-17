# 05 · Test execution results

> **17 Dec evening · Android retest** — Plan loaded, created one task on rapid double Save, toggled completion twice and retained the reopened task through a force-stop. Chat and Quick add worked with the keyboard open at 1.0 and 2.0. Plan followed campus midnight in SGT and UTC. See the [cold-launch evidence](../2026-12-17-cold-verification/README.md). Acceptance remains at 61 BLOCKED.

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

Format required by the spec: `ID / build / OS / result / actual vs expected / evidence`.

**Build:** `c9dd467` + uncommitted Home change (branch `feature/home-screen`). Talk and Plan logic match `4bed30b` (the spec's target), apart from the Home entry points; see `PROGRESS.md`.
**OS / device:** Android 15 emulator (Pixel 4a profile, 392.7 dp wide), Expo Go, text 1.0 unless stated, **reader off** (TalkBack not on the image). **No iPhone run** (needs macOS or a physical iPhone).
**Server:** private disposable Django `127.0.0.1:3001`, fresh SQLite, server clock frozen at 27 Jan 2027 07:30 SGT. Phone clock set to the same day (runs forward).
**Evidence paths:** `S/` = `C:\Users\lukel\AppData\Local\Temp\claude\s\426412095482\scratchpad\` (`evidence/*.png|xml`, `runs/acceptance-*.log`). Scratchpad files are temporary: copy before a reboot if you need them kept.

## Status rule applied

A check tried on the emulator that broke at a step is **FAIL** (first divergent step named). A check not attempted on the device because of DEF-001 or a missing reader/phone is **BLOCKED**.

A check is **PASS** only if the user outcome, shared checks and independent readback agree **on both platforms, at default and maximum text, reader off and on** (Run rules). No check met that, so **no check is PASS**. Where the Android reader-off part matched, the check is **BLOCKED** (the rest needs an iPhone, TalkBack or a physical phone), and the matching part is recorded.

## Baseline summary before DEF-001 fix

| Status | Count | IDs |
|---|---|---|
| PASS | 0 | |
| FAIL | 4 | UI01, TK04, DP01, DP02 |
| BLOCKED: feature absent (W) | 30 | NA01–06, TK05–07, NS01–10, DP03–07, DP16, FT01–05 |
| BLOCKED: environment or DEF-001 | 21 | UI02, UI03, AC01, AC05, AC06, TK01–03, TK08, TK09, DP08–10, DP13–15, DP17–19, DP21, DP22 |
| NOT RUN | 6 | AC02, AC03, AC04, DP11, DP12, DP20 |
| **Total** | **61** | |

## Baseline results

| ID | Build | OS | Result | Actual vs expected | Evidence |
|---|---|---|---|---|---|
| UI01 | Home build | Android 15 emu | **FAIL** | First divergent step: 1 (open the keyboard in Chat): the tab bar sits above the keyboard and covers the message box and Send. Expected: keyboard and tabs never obscure focus or actions. Detail: with the keyboard open the tab bar rides above it and covers the field and Send (chat) / Save (quick add); the keyboard also stays open after leaving the chat, covering the Talk list (DEF-002). Home at max text (2.0): no clipping, tiles one per row, all actions reachable ✔ | `S/evidence/tk04-reopen.png`, `def002-talk-list-keyboard.png`, `s7-keyboard-up.xml (16 Dec: tabs at y 1301–1488 px, Save pushed below them)`, `h16-max-text-middle.png` |
| UI02 | — | — | BLOCKED | No TalkBack on the emulator image; no iPhone | — |
| UI03 | — | — | BLOCKED | Needs reader on. Static: the app has no swipe actions (grep). OBS-01 (unexplained screen change during scripted scrolls) not reproduced; one hypothesis is DEF-002, unconfirmed | `x2.png`, `tk03-top2.png` |
| AC01 | Home build | Android 15 emu | BLOCKED | API half ✔ (empty list, public phrases, no auth HTTP). Device: guest can use Communicate; Plan can't load (DEF-001) so "recovery → empty list" can't be shown | `runs/acceptance-5.log`, `01-cold-start.png` |
| AC02–AC04 | — | — | NOT RUN | Mock-auth screens; not exercised on device in this cycle (Jest covers parts, which doesn't count) | — |
| AC05 | API | Django | BLOCKED | API half ✔ (own lists only; foreign PATCH/DELETE 404). Device half blocked by DEF-001 | `acceptance-5.log` |
| AC06 | API + emu | Django, Android | BLOCKED | API half ✔ (headerless → 400; phrases need no ID). Device: with no usable ID (DEF-001) the app sends zero scoped requests and explains the failure ✔; "restore ID and retry" impossible until DEF-001 is fixed | `acceptance-5.log`, `03-today-retry.png` |
| TK01 | Home build | Android 15 emu | BLOCKED | Android reader-off part **matches**: one public `GET /api/phrases` 200; card "I need help" shows "I need assistance." in full; Flip turns only the message 180°; controls upright and reachable; speech engine binds only after Speak. Needs iPhone + TalkBack | `tk01-show/flipped/flip-back`, server log |
| TK02 | Home build | Android 15 emu | BLOCKED | Android part **matches**: spaces → "Write a phrase first."; 201 → "Use 200 characters or fewer. You have 201."; 200 saves and wraps fully (scroll to Speak/Flip); kept after tab switch; gone after cold restart; no server write. W durable save: BLOCKED (no route) | `tk02-*` |
| TK03 | Home build | Android 15 emu | BLOCKED | Android part **matches** (mic denied, no prompt): one synthesis request per Speak; Stop ended a ~12 s phrase after ~1.6 s; Back ended it after ~0.8 s. Judged from audio logs, not by ear. Speech-unavailable variant NOT RUN | `tk03-*`, logcat |
| TK04 | Home build | Android 15 emu | **FAIL** | First divergent step: 3 (Them types "Room 210." and presses Send): with the keyboard open, Send is under the raised tab bar; the scripted tap could not find Send and the reply was never sent (DEF-002). No capture was taken with the text typed; `tk04-reopen.png` shows the same keyboard state covering the box and Send. ✔ blank Send disabled (keyboard closed), Me message kept after Back+reopen, no HTTP | `tk04-reopen.png`, `def002-talk-list-keyboard.png` |
| TK08 | Home build | Android 15 emu | BLOCKED | Android part **matches**: "Keep it" keeps history; confirmation says "This can't be undone"; "Yes, clear it" empties; still empty on reopen; phrases intact. Only one message existed (TK04 failed). "Keep it" partly under the tab bar until scrolled. W Undo: BLOCKED | `t8-dialog`, `t8-kept`, `t8-cleared`, `t8-reopen` |
| TK09 | Home build | Android 15 emu | BLOCKED | Offline part **matches**: plain load error + Try again; chat works offline; after reconnect one retry = one GET, nine cards back. Malformed-200 part NOT RUN (needs a proxy) | `tk09-offline`, `tk09-recovered`, server log |
| DP01 | Home build + API | Android 15 emu, Django | **FAIL** | API half ✔ (ranges 27 Jan / 28 Jan / 27 Jan–2 Feb; scores 225, 96, null). Device: first divergent step 1 (open Today): "Couldn’t load your tasks. This phone could not be identified, so nothing was sent." instead of X, Y, Z (DEF-001) | `acceptance-5.log`, `01-cold-start.png`, `03-today-retry.png` |
| DP02 | Home build | Android 15 emu | **FAIL** | API half ✔ (one POST, defaults, score 150, done = set). Device: first divergent step 3 (Save "Read chapter 3"): "This phone could not be identified, so nothing was sent." No POST reached the server (DEF-001). Typed name kept ✔ | `06-dp02-save-result.png` |
| DP08 | — | — | BLOCKED | Needs the Today list on device (DEF-001) | — |
| DP09, DP10, DP13, DP14, DP15, DP17, DP18, DP19, DP21, DP22 | API | Django | BLOCKED | API halves ✔ (see `acceptance-5.log`; DP15 five busy-ness cases; DP19 two variants; DP21 SGT roll, past date 400). Device halves blocked by DEF-001. DP21 phone-time-zone drift not tested | `acceptance-5.log` |
| DP11, DP12, DP20 | — | — | NOT RUN | Need fault injection (lost response, offline/slow/500/malformed) | — |
| W rows (30) | — | — | BLOCKED | Feature absent in the build; capability named in report 03 | 03 |

## Baseline automated suites (supporting evidence only, not acceptance)

| Suite | Command | Result (17 Dec 2026) |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0 |
| Unit + screen | `npm test` | Node 11/11; Jest 42 suites, 556/556 |
| API acceptance (private Django) | `npm run test:acceptance` | 21/21 |
| Backend | `pytest` (16 Dec) | 355 passed |

## 17 Dec retest after DEF-001

This section supersedes the baseline for the uncommitted Home build with the Expo crypto fallback. Android 15, Expo Go, text 1.0, reader off. Django used loopback port 3001. The emulator was reset to 07:30 SGT for Save and ran forward. Device variants reused the same isolated guest, resetting fixture fields between cases. A fresh install and clean snapshots for every variant were unavailable. All partial matches remain BLOCKED pending shared checks.

| ID | Result | Device observations and remaining gaps | Scratchpad evidence under S/evidence |
|---|---|---|---|
| DP01 | BLOCKED | Today showed X, Y, Z with 225, 96 and no priority, plus F in Schedule. Tomorrow was empty. Week included L. The three GET ranges matched. Delayed response and W swipe unverified. | rr01today, rr01tom, rr01weekend |
| DP02 | BLOCKED | With the keyboard down, scroll to Save and tap twice. One POST returned 201. SQLite showed one Jan 27 row with 08:00–22:00, 30 min, MEDIUM and 150. Done and reopen each returned PATCH 200 for that ID. The detail showed Done then Mark done. List and database confirmed the reopened task. Blank and 121 characters were rejected in a separate run with no POST. Done grouping and keyboard-up access remain unverified in this retest. | r01–r05, rrinvalid, rrlongresult |
| DP13 | BLOCKED | Effort 12/15. X 09:00–09:25, Y 11:30–11:55, Z 14:00–14:55. GET after Back showed no planned times. See OBS-02 for Z’s reason. | rr13, runs/plans.log under S |
| DP14 | BLOCKED | Adding H gave 16/15 and a warning. Moving H to tomorrow restored 12/15 without a warning. The 15/15 control ran only in API tests. | rr14high, rr14normal |
| DP17 | BLOCKED | Z was missed at 14:50 with a focus and break explanation. Extending to 14:55 fit Z once. Changes used the fixture API. | rr1750, rr1755 |
| DP22 | BLOCKED | Empty and F-only previews explained why nothing could be planned and had no Use this plan button. F stayed in Schedule. | rr22empty, rr22fixed, rrbeforeday |
| DP03–07, DP16 | BLOCKED | The required walkthrough features remain absent. | Report 03 |
| DP08 | BLOCKED | Cancel kept Z. Undo was still available after waiting over five seconds and retained Z’s times without a DELETE. This was one run, without instrumented 4.9/5.0/5.1-second taps. | rr08cancel, rr08kept, rr08pending, rr08undo |
| DP15 | BLOCKED | Fixed Y triggered a warning at 11:29 for Busy-ness 5 and 4. No warning for 11:30 or 11:31 at 5, or 11:29 at 3. | rr15295, rr15305, rr15315, rr15293, rr15294 |
| DP18 | BLOCKED | Double-tap sent one successful adopt. Plan saved appeared once. Relaunch showed the expected times for X, Y and Z. F had no planned fields. Changing Z to 25 minutes cleared only its planned times. | rr18result, rr18again, rr18patchbelow |
| DP19 | BLOCKED | Changing X and advancing Django to 09:01 separately gave 409, specific explanations and Make a new plan. Neither wrote any times. Fresh X ended at 09:35 after duration change and started at 09:15 after expiry. Only the server clock advanced for expiry. | rr19changederr, rr19lateerr, rr19changedfresh, rr19latefresh |
| DP09 | BLOCKED | Done, leaving for Home, starting a preview and deleting Y each committed X once. DELETE preceded POST /api/plan. Only Y offered Undo on the second delete and GET returned only Y after Undo. Rejected DELETE still needs a controlled fault. | rr09Doneafter, rr09Homeafter, rr09Planmydaypreview, rr09Secondagain |
| DP10 | BLOCKED | The private launcher disables throttling. No controlled 429 was available on device. The API test covers the successful payload. | S/runs/acceptance-10.log |
| DP11, DP20 | NOT RUN | No controlled loss of a committed response. | — |
| DP21 | **FAIL** | Step 2, reopen at 16:00Z. Singapore advanced to Jan 27. UTC kept requesting Jan 26 and showed an empty list despite four Jan 27 tasks. See DEF-003 for the request trace. The past-date and 09:07 checks ran against Django. | rr21Singapore1559, rr21Singapore1600, rr21UTC1559, rr21UTC1600 |
| AC05 | BLOCKED | One emulator only. Relaunch retained the guest’s plan. Two independent identities and foreign write rejection were tested only by the API suite. | rr18again, S/runs/acceptance-10.log |
| AC06 | BLOCKED | Original missing-ID refusal and post-fix successful scoped writes occurred in separate runs. No in-place ID failure and restoration with a retained draft. | r01–r05 and baseline AC06 |
| DP12 | BLOCKED | Offline GET and preview each gave a connection error and Try again. Both recovered to the correct empty state on retry. Delay, 500 and malformed responses remain untested. | rr12load, rr12preview, rr12previewretry, rracretry |
| AC01 | BLOCKED | Existing guest across two offline intervals. Account and Back worked. Chat accepted Hello. Plan showed a connection error until online retry returned 200 and an empty list. Fresh offline install remains untested. | rracaccount, rracback, rractype, rracoffline, rracretry |

### Totals before DEF-002 fix

**61 checks · 0 PASS · 3 FAIL · 53 BLOCKED · 5 NOT RUN**. UI01, TK04 and DP21 failed. AC02–04, DP11 and DP20 remain NOT RUN. All other checks are BLOCKED. Unchanged IDs retain baseline evidence.

### Retest automation and redacted Django excerpts

Typecheck exited 0. Node passed 11/11 and Jest passed 559/559 across 42 suites. The first acceptance run stopped before tests on the native Expo crypto import. The approved Node-only guard throws on unexpected use. Standard npm run test:acceptance passed 21/21 against private Django on both subsequent runs with this guard. S/runs contains r-tc.log, r-test.log and acceptance-6, -9 and -10 logs. A same-name fixture from an earlier synthetic acceptance run was removed during cleanup. The final rerun used fresh identities.

Host log times on 17 Dec. Both PATCH requests used the same task ID.

~~~text
[17/Dec/2026 13:04:23] "POST /api/activities HTTP/1.1" 201 275
[17/Dec/2026 13:04:23] "GET /api/activities?from=2027-01-27&to=2027-01-27&order=priority HTTP/1.1" 200 278
[17/Dec/2026 13:04:50] "PATCH /api/activities/[task] HTTP/1.1" 200 274
[17/Dec/2026 13:04:59] "PATCH /api/activities/[task] HTTP/1.1" 200 275
[17/Dec/2026 13:05:17] "GET /api/activities?from=2027-01-27&to=2027-01-27&order=priority HTTP/1.1" 200 278
[17/Dec/2026 13:12:30] "POST /api/plan/adopt HTTP/1.1" 409 81
[17/Dec/2026 13:12:48] "POST /api/plan/adopt HTTP/1.1" 409 74
[17/Dec/2026 13:13:06] "POST /api/plan/adopt HTTP/1.1" 200 1321
[17/Dec/2026 13:20:44] "GET /api/activities?from=2027-01-27&to=2027-01-27&order=priority HTTP/1.1" 200 13
~~~

## Results after DEF-002 · 17 Dec

**61 checks · 0 PASS · 1 FAIL · 55 BLOCKED · 5 NOT RUN**. DP21 still fails. AC02–04, DP11 and DP20 remain NOT RUN. The other 55 are BLOCKED. This update supersedes the UI01 and TK04 baseline failures and the keyboard limitation in DP02.

Android 15, UniE_Compact_API35, Expo Go, reader off, microphone denied. The working tree includes Home and both fixes. Metro’s cached cold launch still showed the older tabs. The two updated modules were loaded via Fast Refresh from Metro’s Android JavaScript output. The emulator ran forward on Jan 27. Django stayed at 07:30 SGT on the private server. A clean launch of the updated bundle remains unverified.

| ID | Result | Observed with keyboard open | Evidence |
|---|---|---|---|
| UI01 | BLOCKED | At text 1.0 and 2.0 the tabs disappeared. Scrolling exposed the full Send and Save buttons. Back from Chat and successful Save closed the keyboard and restored tabs. Longest values and matched invalid/loading/error screenshots remain outstanding. | [Default Send](evidence/def-002/reply.png), [large Send](evidence/def-002/maxreply.png), [large Back](evidence/def-002/maxback.png) |
| TK04 | BLOCKED | Me sent “Which room?” and Them sent “Room 210.” at both sizes. Blank Send was disabled at 1.0. Back and reopen at 1.0 preserved speaker labels and order. Screen reader announcements and a cold restart with the updated bundle remain unverified. | [Both](evidence/def-002/both.png), [reopen](evidence/def-002/reopen.png), [large conversation](evidence/def-002/maxboth.png) |
| DP02 | BLOCKED | At each size, scrolled and tapped Save with the keyboard open. POST /api/activities returned 201 at 13:54:34 and 13:55:39 host time. Both rows had priority 150. Removed the two exact test IDs via private Django and confirmed an empty list. | [Save](evidence/def-002/save.png), [saved](evidence/def-002/saved.png), [large Save](evidence/def-002/maxsave.png), [large saved](evidence/def-002/maxsaved.png) |

The [Talk screen after Back](evidence/def-002/back.png) shows the restored tabs. See report 09 for automated regression results.

## Current results after DEF-003 · 17 Dec

**61 checks · 0 PASS · 0 FAIL · 56 BLOCKED · 5 NOT RUN**. AC02–04, DP11 and DP20 remain NOT RUN. This section supersedes the earlier DP21 failure.

**DP21 · BLOCKED for full coverage.** The rollover matched the spec on Android 15, UniE_Compact_API35, Expo Go, text 1.0, reader off. The uncommitted Home build includes DEF-001 through DEF-003. The updated modules came from Metro via Fast Refresh. Plan was backgrounded, the device and private Django clocks were advanced together, and Plan was reopened. We then opened Home and returned to Plan at each instant. The same guest had only F, X, Y and Z, all dated Jan 27.

| Device zone | Jan 26 at 15:59Z | Jan 26 at 16:00Z | Home after midnight SGT |
|---|---|---|---|
| Asia/Singapore | [Jan 26 empty](evidence/def-003/sgbefore.png) | [Jan 27 tasks](evidence/def-003/sgafter.png) | [10:00 tutorial](evidence/def-003/sgafterhome.png) |
| Etc/UTC | [Jan 26 empty](evidence/def-003/utcbefore.png) | [Jan 27 tasks](evidence/def-003/utcafter.png) | [10:00 tutorial](evidence/def-003/utcafterhome.png) |

The [12 Django GETs](evidence/def-003/requests.txt) all returned 200. Each group of three is Plan, Home, Plan. The first six cover Singapore and the last six UTC. The timestamps are host times. API acceptance also confirmed the past-date 400 and the 09:07 SGT lower bound. A clean cold launch of the new bundle, iPhone, maximum text and reader coverage remain unverified for DP21.

## Clean-launch retest · 17 Dec (latest)

**61 checks · 0 PASS · 0 FAIL · 56 BLOCKED · 5 NOT RUN.** Nothing changes. This retest confirms the three defect fixes on a clean bundle, but no check's full spec was met: iPhone, readers, max text, physical phones and fault variants are still missing.

- **Build:** fresh Metro, `--clear`, `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001`, no visual fixture, no `CI`.
  - Before launch, the served Android bundle was checked for the private URL and the three fixes.
  - Expo Go was force-stopped and cold-started. No Fast Refresh. This removes the "Fast Refresh only" limit noted above for DEF-002 and DEF-003.
- **DEF-001 · PASS:**
  - Load works.
  - One tap with the keyboard open saves (1 POST 201).
  - A sequential double-tap gives 1 POST and 1 row.
  - Done and Reopen each send one PATCH 200.
  - After a cold relaunch, Done persists, and an independent API readback agrees.
- **DEF-002 · PASS** at text 1.0 and 2.0:
  - Both speakers can send with the keyboard open, and blank Send is disabled.
  - Back closes the keyboard and the tabs return. History survives.
  - Quick add Save works with the keyboard open.
  - New **OBS-03** (report 06): Send can sit behind the keyboard until the user scrolls.
- **DEF-003 · PASS:**
  - Eight scenarios passed: cold launch at 15:59Z, background/resume to 16:00Z, Plan left open across 16:00Z, and cold launch at 16:00Z, each in Asia/Singapore and Etc/UTC.
  - Home and Plan agree, and all 20 GETs requested the campus date.
- **DP21** stays BLOCKED. Its Jan 26 preview, 09:07 lower bound on the device, iPhone and reader coverage are still open.
- **Automated, same tree:** typecheck 0, lint 0, Jest 42/42 suites 565/565, private acceptance 21/21 (`evidence/acceptance.log`).
- **Evidence:** [../2026-12-17-clean-launch/README.md](../2026-12-17-clean-launch/README.md), in the repo, 122 files.

## Phase C results · 17 Dec (latest)

The full table is in [../2026-12-17-phase-c/README.md](../2026-12-17-phase-c/README.md), and current statuses are in [CURRENT-STATUS.md](CURRENT-STATUS.md).

**Status changes:**
- AC02, AC03, AC04 and DP20: NOT RUN → BLOCKED (Android reader-off part done).
- **DP11: NOT RUN → FAIL.** First divergent step: step 1, where one Save produced 2 POSTs and 2 rows. This is DEF-004.

**Android parts matched, status unchanged (BLOCKED):**
- AC01, AC05, AC06
- DP01, DP02, DP09, DP10, DP12
- TK09 (malformed)

**Not run:** DP08 precise timing (needs a scripted clock).

**Totals:** 61 = 0 PASS · 1 FAIL · 60 BLOCKED · 0 NOT RUN.

## DP11 · 17 Dec evening (latest)

After the DEF-004 fix, DP11's Android rerun made one task. Owner ruled that the idempotent transport resend meets step 1's intent. **DP11: FAIL → BLOCKED.** Totals: 61 = 0 PASS · 0 FAIL · 61 BLOCKED · 0 NOT RUN.
