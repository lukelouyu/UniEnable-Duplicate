# QA cycle · progress log (resume here)

> **17 Dec evening · Android retest** — Retested DEF-001 through DEF-003 on Android 15 with Fast Refresh off. Reused healthy private Django and restarted Metro in real mode. Excluded earlier runs affected by concurrent changes. Restored SGT, 1.0 text and the private clock. Removed only this run’s synthetic tasks. See the [cold-launch evidence](../2026-12-17-cold-verification/README.md). Acceptance remains at 61 BLOCKED.

Last updated 17 Dec 2026. The retest below supersedes the historical handoff. Spec: `docs/REAL_USER_E2E.md` (61 checks). Statuses: PASS / FAIL / BLOCKED / NOT RUN. **Nothing committed.**

## Latest checkpoint · DEF-004 fix (17 Dec evening, Claude Code)

- Owner said "apply your recommendation": option A, Idempotency-Key. Changed `API.md`, Django (`unienabler-backend`: model, migration 0005, create view, tests) and `apps/mobile/src/api.ts` plus tests. Failing tests written first.
- Results: backend 360 passed, Jest 568/568, typecheck 0, lint 0, acceptance 21/21. DP11 Android rerun: 1 row (was 2).
- Owner ruled an idempotent resend meets DP11's intent. Status: **0 PASS · 0 FAIL · 61 BLOCKED · 0 NOT RUN.** Release: INSUFFICIENT EVIDENCE (NO-GO lifted).
- Environment: private Django restarted with the new code (same DB and clock). Proxy stopped. Metro on 8081 → 3001. Test row deleted by exact ID. Nothing committed in either repo. Backend not deployed.

## Earlier checkpoint · Phases C and D (17 Dec, Claude Code)

**Current status:** [CURRENT-STATUS.md](CURRENT-STATUS.md) is the single authoritative list. **61 = 0 PASS · 1 FAIL (DP11) · 60 BLOCKED · 0 NOT RUN. Release: NO-GO** while DEF-004 is open. Nothing committed.

- **Phase C** (owner approved the proxy and fresh identities): [../2026-12-17-phase-c/README.md](../2026-12-17-phase-c/README.md).
  - New **DEF-004 (High):** a lost create response → Android silently resends → duplicate task.
  - AC02–04 and DP20 moved from NOT RUN to BLOCKED. DP11 is FAIL.
  - Android reader-off parts matched for AC01, AC05, AC06, DP01, DP02, DP09, DP10, DP12 and TK09.
  - DP08 timing was not run.
- **Phase D:**
  - Every report (03–11) now opens with a pointer to CURRENT-STATUS. Report 10's headline is NO-GO. Reports 04, 07, 09 and 11 have "latest" sections.
  - Historical sections were left as history.
- **Environment now:**
  - Proxy stopped.
  - Metro (this session) on port 8081 with `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001`.
  - Private Django on port 3001, clock 07:30 SGT.
  - Emulator: SGT, text 1.0, online.
  - Expo Go data cleared once; the current guest is `de46fdac…`.
  - All synthetic rows deleted by exact ID.
- **Next (owner decisions):** DEF-004 fix approach, OBS-02 wording, OBS-03 keyboard layout. Then the people-with-phones work in report 11.

## Earlier checkpoint · clean-launch retest (17 Dec, Claude Code)

**Still INSUFFICIENT EVIDENCE. 0 PASS, 0 FAIL, 56 BLOCKED, 5 NOT RUN (61).** Nothing committed.

- **Phase A done.**
  - The old CI-mode Metro was stopped. An outside restarter brought it back twice, and the owner stopped it.
  - Fresh Metro: `--clear`, private API, no fixture. The bundle was checked, then Expo Go was cold-started with no Fast Refresh.
  - DEF-001, DEF-002 (text 1.0 and 2.0) and DEF-003 (8 SGT/UTC scenarios) all pass their retests.
  - Evidence and steps: `docs/qa/2026-12-17-clean-launch/README.md`.
- **Phase B done.** No code change needed.
  - Listener and timer cleanup, the stale-response guard, the year end and a Quick add draft spanning midnight are all handled.
  - Minor notes:
    - Web has no keyboard events, so the tabs stay visible on web.
    - A manual clock change while the app is in the foreground is only noticed at the next midnight timer or on resume.
- **New OBS-03** (Low): with the keyboard open, Send can be hidden until the user scrolls. **OBS-02** cause found in the planner (`_or3`). Both are in report 06 and need owner decisions.
- **Automated on this tree:** typecheck 0, lint 0, Jest 565/565, private acceptance 21/21.
- **Environment now:**
  - Emulator on SGT, phone time 27 Jan 2027 ~07:30, text 1.0, online.
  - Server clock `2027-01-27T07:30:00+08:00`.
  - Every synthetic activity from this run was deleted by exact ID.
  - Running: private Django (port 3001, original task `bc61f76eu`), the emulator, and this session's Metro (port 8081, started from `apps/mobile`).
- **Next:** Phase C needs the owner's approval for fault injection and extra identities (see the session's proposal). Then Phase D reconciles reports 03, 04 and 07–11.

## Current checkpoint · 17 Dec retest

**INSUFFICIENT EVIDENCE** for release. **0 PASS, 0 FAIL, 56 BLOCKED, 5 NOT RUN**. Reports 05, 06 and 10 have the current results. Earlier counts below are historical.

- DEF-001 verified for load, save, Done, reopen and persistence on the emulator. DP01 and DP02 remain BLOCKED for full coverage. DEF-002 fixed in TabBar and ChatScreen. UI01 and TK04 are BLOCKED for remaining coverage. See report 05 and evidence/def-002/. Three new tests failed first. Typecheck and lint passed, Node 11/11, Jest 562/562, private acceptance 21/21.
- The running Metro session serves stale Android bytecode on cold launch. Fast Refresh loaded the current compiled TabBar and ChatScreen for the emulator checks. Before cold verification, start fresh Metro with the private API. Text restored to 1.0 and both synthetic tasks removed. No commit.
- DEF-003 fixed. Plan and Home rolled over to Jan 27 at 16:00Z in both SGT and UTC after Fast Refresh. DP21 is BLOCKED for the remaining checks. See report 05 and evidence/def-003/. Typecheck and lint passed, Jest 565/565, Node 11/11, focused UTC 61/61, private acceptance 21/21. Restored the Singapore zone and QA clock, removed the four exact fixture IDs and confirmed an empty list. Review OBS-02 with the planner owner.
- The acceptance runner failed before executing tests on the native expo-crypto import. With owner approval, acceptance/setup.ts now guards that import and throws if the harness calls it. No HTTP responses were mocked. Typecheck exit 0, Node 11/11, Jest 559/559, private acceptance 21/21 twice with the saved guard. See S/runs/acceptance-6.log, acceptance-9.log and acceptance-10.log.
- During fixture cleanup a same-name task belonging to an earlier disposable acceptance run was deleted. The suite ran again with fresh synthetic identities. Use exact fixture IDs for cleanup.
- Pending work includes a fresh offline guest, two devices, controlled ID restoration and network faults, precise Undo timing, default and max text with readers, physical phones and consented sessions. DP12 offline was exercised, so it is BLOCKED. AC02–04, DP11 and DP20 remain NOT RUN.
- No commit. The emulator, Metro and private Django remain available. Django is back at 07:30 SGT and the emulator is on Singapore time. Evidence under S/evidence and S/runs is temporary. The last supplied Claude meter was 92%. No live usage reading was available.

## Historical baseline

**All 11 reports are written** and were checked by an independent reviewer. Its findings were fixed: the TK04 evidence, DP15's API half, the first divergent step for each FAIL, the DP01/DP02 consistency, and the DEF-001 wording, severity and source path.

| # | Report | State |
|---|---|---|
| 01 | Test inventory | Done (16 Dec) |
| 02 | Test strategy | Done |
| 03 | Traceability matrix | Done; 17 Dec update section supersedes the baseline status column |
| 04 | Environment readiness | Done; 16–17 Dec update section added |
| 05 | Execution results | Done (authoritative statuses) |
| 06 | Defect register | Done |
| 07 | Accessibility audit | Done (no compliance claim) |
| 08 | Coverage and gaps | Done |
| 09 | Regression | Done |
| 10 | Release readiness + dashboard | Done: **NO-GO** for the tested build (Expo Go on Android) |
| 11 | Manual checklist | Done |

## Results

| Status | Count | IDs |
|---|---|---|
| PASS | 0 | |
| FAIL | 4 | UI01, TK04, DP01, DP02 |
| BLOCKED: feature absent (W) | 30 | NA01–06, TK05–07, NS01–10, DP03–07, DP16, FT01–05 |
| BLOCKED: environment or DEF-001 | 21 | UI02, UI03, AC01, AC05, AC06, TK01–03, TK08, TK09, DP08–10, DP13–15, DP17–19, DP21, DP22 |
| NOT RUN | 6 | AC02, AC03, AC04, DP11, DP12, DP20 |

- **API halves on the private Django:** 16 checks, 21/21 tests (`npm run test:acceptance`).
- **Android parts that matched with the reader off:** TK01, TK02, TK03 (judged from audio logs), TK08, TK09 offline, and AC06's "send nothing without an ID".

## Defects

- **DEF-001 (Critical):** on Expo Go Android the phone can't be identified, so no task can load or save. Cause diagnosed from source (`apps/mobile/src/services/deviceIdentity.ts:66–71` needs `crypto`, which Expo Go's Hermes lacks); no log was captured. A production build wasn't tested.
- **DEF-002 (High):** the keyboard pushes the tab bar over fields and actions (chat Send, quick-add Save). The keyboard can also stay open after leaving the chat. Present on the 16 Dec baseline too.
- **OBS-01 (unconfirmed):** a screen change without a matching tap during scripted scrolling; not reproduced.

## Build and environment

- **Build:** `feature/home-screen` = `c9dd467` + the uncommitted Home change.
- **Emulator:** `UniE_Compact_API35` (Android 15, Expo Go, no TalkBack).
- **Private Django:** `127.0.0.1:3001`, reached from the emulator as `10.0.2.2:3001`, with a frozen server clock.
- **Evidence:** in the scratchpad `C:\Users\lukel\AppData\Local\Temp\claude\s\426412095482\scratchpad\evidence\` and `...\runs\`. These are temporary, so copy them before a reboot. The Home evidence is kept in `docs/superpowers/evidence/2026-12-17-home/`.

## Next steps

1. Fix DEF-001, then DEF-002, each with a failing test first. Both are separate tasks that need the owner's go-ahead.
2. Rerun the device halves: AC01/05/06 and DP01–DP22.
3. A person with phones runs report 11 (TalkBack, VoiceOver, max text, students with consent).
4. Add fault injection for DP11, DP12, DP20 and TK09 malformed.
5. Not done yet:
   - Copy the scratchpad evidence into the repo if you want it kept.
   - Stop the background processes: private Django (port 3001), emulator, Metro (port 8081).
   - Commit, only if the owner asks.

## Session pause rule

The owner asked to stop at 95% of the 5-hour limit and use the rest for this file. Usage was 80% at the last check, so work stopped by choice, not at the limit.

## Update · DEF-001 fix (17 Dec 2026, uncommitted)

The owner asked: "Fix DEF-001".

**What changed:**
- Added `expo-crypto ~58.0.9` (Expo's own module, already in Expo Go): `apps/mobile/package.json` and the root `package-lock.json`.
- `apps/mobile/src/services/deviceIdentity.ts`: `generateRandomDeviceId(fallback?)` uses Web Crypto when it exists, otherwise the secure byte source passed in. It never uses `Math.random`. A failing source, or one giving the wrong length, still fails closed (`generator-unavailable`).
- `apps/mobile/src/services/appDeviceIdentity.ts`: the app passes `expo-crypto`'s `getRandomBytes` (`appGenerateDeviceId`).
- Protected `deviceId.ts` is untouched.

**Tests:**
- T-ID-23, T-ID-24 and T-DEV-05 added. T-ID-23 and T-DEV-05 failed first and pass now. T-ID-24 passed from the start and guards the new path.
- Full checks: typecheck 0, lint 0, Node 11/11, Jest 42 suites, 559/559.
- `npm run test:acceptance` was **not** re-run after this change.

**On the emulator (Expo Go, cold start against the private Django):**
- Home's card shows "Nothing else with a set time today." instead of the identity error.
- Plan shows "Nothing planned for today."
- The server logged `GET /api/activities?from=2027-01-27&to=2027-01-27&order=priority` → 200.
- Evidence: `d1-home`, `d2-plan`.
- **Not verified:** saving a task (DP02). The scripted tap couldn't find Save with the form open (likely DEF-002) and no POST was sent.

**DEF-001 status:** fixed in code and on the emulator for loading. Saving on a device still needs checking.

**Next:**
1. Check DP02 Save by hand. Fix DEF-002 (keyboard and tab bar).
2. Re-run `npm run test:acceptance`.
3. Rerun the device halves of AC01/05/06 and DP01–DP22.
4. Then update reports 05, 06 and 10. They still describe DEF-001 as open.

## Checkpoint · 17 Dec 2026 handoff

**Status:** DEF-001 fixed in code and verified on emulator for loading. Saving (DP02) not yet verified. Usage at 89% of 5-hour window; stopped to stay under 95% rule.

**Uncommitted work:** Home screen + DEF-001 fix on `feature/home-screen`.

**Background:** Django (port 3001), emulator, Metro still running.

**Handoff ready:** All infrastructure, tests (559/559), and reports complete. Next phase is verification steps + DEF-002 fix.



