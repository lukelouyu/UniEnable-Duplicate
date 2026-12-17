# Release criteria: the single source of truth for "submitted"

Written 17 Dec 2026, in step 4. This file decides whether the release can be submitted.
Where another report gives a different count or status (`docs/qa/2026-12-16/CURRENT-STATUS.md`,
reports 03, 05, 08, 10 and PROGRESS.md), **this file wins** for the release decision. Those
reports remain the record of what was run.

Spec: `docs/REAL_USER_E2E.md` (61 checks). Manual checklist: `docs/qa/2026-12-16/11-manual-testing-checklist.md`.

## 1. Verdicts

There are only three verdicts.

| Verdict | Meaning | What it must name |
|---|---|---|
| **PASS** | The check was run in full at the accepted evidence tier (section 3) **on real devices**. The user outcome and an independent server readback agree. | The evidence file: screenshots or a focus transcript, plus the readback. |
| **BLOCKED-BY-FEATURE** | The product can't do it yet, or what exists is a mock. | The milestone, and the person who builds it. |
| **BLOCKED-BY-ENVIRONMENT** | The feature exists, but the check has not been run at the accepted tier. | The device, setup or deployment that is missing. |

Rules that can't be bent:
- **No PASS without a real-device run at the accepted tier.** An emulator, Expo Go, the
  acceptance suite or Jest is evidence *towards* a check. None of them is a PASS.
- **No PASS for anything that runs on a mock.** Sign-in is a mock today (`docs/AUTH_DECISION.md`).
- An automated result never changes a verdict. It is listed as supporting evidence only.

## 2. Scope of this release

**In scope: every check in the manual checklist (22 checks).** These are UI01, UI02, UI03, TK01,
TK02, TK03, TK04, TK08, TK09, AC01, AC02, AC03, AC04, DP01, DP02, DP08, DP09, DP11, DP13, DP18,
DP20 and DP22. DP11 and DP20 come from the checklist's "Update · 17 Dec". For TK02, TK08 and
DP08 only the **Build** part is in scope. Their **W** variants (saving across restarts, chat
Undo, the five-second undo window) are not.

**Owner decision needed: 9 Build checks that are not in the checklist.** These are AC05, AC06,
DP10, DP12, DP14, DP15, DP17, DP19 and DP21. They test features this release ships, and they all
have an on-device half. **Recommendation: add them to scope.** Until the owner rules, they are
listed in section 4b and **count as in scope**, which is the stricter reading.

**Out of scope: features that aren't built (30 checks).** These are NA01–NA06, NS01–NS10, FT01–FT05,
TK05–TK07, DP03–DP07 and DP16. See section 4c.

**Out of scope: notifications.** `NotificationService` has no backend route, and no screen calls
it. A search of `apps/mobile/src` and `App.tsx`, excluding tests, finds only the wiring in
`appServices.ts`, the interface and `ServiceContext.tsx`. The checklist has no notification
check. It comes back into scope only with a milestone, for example "Use plan & set reminders"
(`startingkit/WORKFLOW.md:333`).

## 3. Accepted evidence tier

| Tier | What it is | Counts for PASS? |
|---|---|---|
| T0 | Automated tests: Jest, the planner tests, and the acceptance suite against a private Django (`docs/qa/2026-12-17-acceptance-evidence.md`) | **No.** Supporting evidence only. |
| T1 | **Android 15 emulator, Expo Go, screen reader off, text 1.0 and 2.0.** This is what the 16–17 Dec QA runs used. | **No.** |
| T2 | A **physical Android phone** with an installed build (not Expo Go), **TalkBack on and off**, at default and maximum text | Required |
| T3 | An **iPhone** with **VoiceOver on and off**, at default and maximum text | Required |

**Plainly: an Android emulator in Expo Go with the reader off, at text 1.0 and 2.0 (T1), is not
the same as a phone with a screen reader.** It tests neither TalkBack nor VoiceOver. It doesn't
test iOS layout, fonts or keyboard behaviour. It doesn't test a real network drop, such as
airplane mode on an installed build, or how a physical device performs. A T1 match proves the
logic and the reader-off layout on one platform, and nothing more.

**Accepted tier for this release: T2 + T3**, on the private Django described in the checklist.
This is the same rule as report 05 ("both platforms, default and maximum text, reader off and
on"). If the owner wants a lower bar, for example **T2 only (Android-only release)**, they must
change this line and sign below. Without that, T1 never counts.

## 4. Verdict for every check (17 Dec 2026)

Evidence keys:
- **PC** = `docs/qa/2026-12-17-phase-c/README.md`
- **CL** = `docs/qa/2026-12-17-clean-launch/README.md`
- **R05** = `docs/qa/2026-12-16/05-test-execution-results.md`
- **ACC** = `docs/qa/2026-12-17-acceptance-evidence.md` (T0)

"T1 matched" means the Android emulator, reader-off part agreed. It is not a PASS.

**Totals: 0 PASS · 3 BLOCKED-BY-FEATURE · 19 BLOCKED-BY-ENVIRONMENT in scope. The 9 extra
checks in 4b are all BLOCKED-BY-ENVIRONMENT. All 30 out-of-scope checks are BLOCKED-BY-FEATURE.**

### 4a. In scope (22)

The "Missing to reach PASS" column names devices: **Android+TB** is a physical Android phone
with TalkBack, and **iPhone+VO** is an iPhone with VoiceOver. Each is needed at default and max text.

| Check | Verdict | Missing to reach PASS | Evidence so far (none is a PASS) |
|---|---|---|---|
| UI01 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO. Max text on every screen. OBS-03 (longer threads at 2.0) needs an owner decision. | CL, R05: T1 at 1.0/2.0 |
| UI02 | BLOCKED-BY-ENVIRONMENT | Focus order, modal focus and announcements, with TalkBack and with VoiceOver | R05, report 07: static labels, roles, ≥48 dp |
| UI03 | BLOCKED-BY-ENVIRONMENT | Reader gestures on both phones | R05: static, no swipe handlers |
| TK01 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: T1 matched |
| TK02 (Build) | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: T1 matched |
| TK03 | BLOCKED-BY-ENVIRONMENT | Heard by ear on both phones, with the reader on | R05: audio logs only |
| TK04 | BLOCKED-BY-ENVIRONMENT | The speaker announced on each bubble (reader), on both phones | CL: T1 |
| TK08 (Build) | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: T1 matched |
| TK09 | BLOCKED-BY-ENVIRONMENT | Real airplane mode on both phones, with the reader on | PC: T1 matched. ACC: T0 (offline and malformed rejected, 9 cards on retry) |
| AC01 | BLOCKED-BY-ENVIRONMENT | Real airplane mode on an **installed build** on both phones, with the reader on | PC: T1 matched. ACC: T0 (no false empty list, no auth request) |
| AC02 | **BLOCKED-BY-FEATURE** | Real sign-in: milestone **M1c**, `/api/auth/*` built by **Luke** (`docs/AUTH_DECISION.md`, option (i)). The T1 run tested the mock. | PC (mock) |
| AC03 | **BLOCKED-BY-FEATURE** | Same as AC02 (M1c, Luke) | PC (mock) |
| AC04 | **BLOCKED-BY-FEATURE** | Same as AC02 (M1c, Luke) | PC (mock) |
| DP01 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | PC: T1 matched |
| DP02 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | PC, CL: T1 matched |
| DP08 (Build) | BLOCKED-BY-ENVIRONMENT | A scripted or stopwatch clock for Undo at 4.9, 5.0 and 5.1 s, on both phones | R05: Cancel and Undo basics |
| DP09 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | PC: T1 matched |
| DP11 | BLOCKED-BY-ENVIRONMENT | **The public server must run the Idempotency-Key fix** (it doesn't: ACC, 17 Dec). Then both phones. | PC (`DP11-rerun/`): T1, 1 row. ACC: T0, the same key returns the same task (local backend only) |
| DP13 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: API half. ACC: T0, Today and Up next through the app's services |
| DP18 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: API half |
| DP20 | BLOCKED-BY-ENVIRONMENT | The error-and-reconcile path on both phones (Android's transport resends, so T1 never reached it) | PC: T1. ACC: T0 (rejects, then the refresh shows the previewed times) |
| DP22 | BLOCKED-BY-ENVIRONMENT | Android+TB, iPhone+VO | R05: API half |

### 4b. Build checks outside the checklist (9, scope pending the owner's ruling)

| Check | Verdict | Missing to reach PASS | Evidence so far |
|---|---|---|---|
| AC05 | BLOCKED-BY-ENVIRONMENT | Two physical phones, and an iPhone | PC. T0 api-checks |
| AC06 | BLOCKED-BY-ENVIRONMENT | iPhone+VO, Android+TB | PC: T1 matched. T0 api-checks |
| DP10 | BLOCKED-BY-ENVIRONMENT | iPhone+VO, Android+TB | PC: T1 matched. ACC: T0 |
| DP12 | BLOCKED-BY-ENVIRONMENT | iPhone+VO, Android+TB | PC, R05: T1 matched. ACC: T0 |
| DP14 | BLOCKED-BY-ENVIRONMENT | Device halves on both phones | T0 api-checks |
| DP15 | BLOCKED-BY-ENVIRONMENT | Device halves. **No T0 test exists yet.** | R05 |
| DP17 | BLOCKED-BY-ENVIRONMENT | Device halves on both phones | T0 api-checks |
| DP19 | BLOCKED-BY-ENVIRONMENT | Device halves on both phones | T0 api-checks |
| DP21 | BLOCKED-BY-ENVIRONMENT | The 27 Jan 09:07 run on a device, iPhone, reader | CL: 8 rollover scenarios. T0 api-checks |

### 4c. Out of scope: features not built (30)

All 30 are BLOCKED-BY-FEATURE. **No milestone in this repo builds them.** `startingkit/WORKFLOW.md`
names none, and the roadmap's M11–M14 differ from it. The owner has to name a milestone before
any of them can enter scope.

| Checks | Missing feature | Milestone | Builder |
|---|---|---|---|
| NA01–NA06 | Campus map, step-free routing, facilities, reporting, sensory map, lift status | not assigned | owner to name |
| NS01–NS10 | NUSMods timetable import | not assigned | owner to name |
| FT01–FT05 | Focus timer and reminders (needs notifications, which are out of scope) | not assigned | owner to name |
| TK05–TK07 | Listening (speech recognition), audio preferences | not assigned | owner to name |
| DP03–DP07 | Set-time and window forms, repeating series, search | not assigned | owner to name |
| DP16 | Strict quiet-time preference | not assigned | owner to name |

## 5. Definition of "submitted"

The release is **submitted** only when **all** of the following are true, each with evidence
listed here:

1. **Every in-scope check is PASS**: the 22 in 4a, plus the 9 in 4b unless the owner removes
   them from scope in writing here.
2. **Which verdicts may stay open:**
   - **PASS:** any number.
   - **BLOCKED-BY-FEATURE:** **only** the 30 out-of-scope checks in 4c, and no others. AC02–AC04
     **may not** stay open, because the owner chose real sign-in for this release.
   - **BLOCKED-BY-ENVIRONMENT:** **0.**
3. **Deployment:** the public API runs the Idempotency-Key fix (migration 0005). This is proved by
   repeating the probe in ACC: the same key must return the same id, and an invalid key must get 400.
4. **Sign-in:** the mock is gone. The bundle search in `docs/REAL_BACKEND_INVENTORY.md` shows
   **0** hits for `createMockAuthService`, and AC02–AC04 pass against Luke's real `/api/auth/*`.
5. **Automated checks are green on the commit being submitted:** typecheck, `npm test`, lint (0
   errors), and `npm run test:acceptance` against the private Django.
6. **Owner decisions are recorded:** the 4b scope, OBS-02 and OBS-03, and whether consented
   student sessions are required (checklist, "Student sessions").

**Status today: NOT SUBMITTABLE.** 0 of 31 in-scope checks pass. 3 are blocked by a feature
(sign-in, waiting on Luke) and 28 by environment (no physical Android with TalkBack, no iPhone
with VoiceOver). The idempotency fix is not deployed.

## 6. Owner sign-off

| Item | Decision | Owner | Date |
|---|---|---|---|
| Scope of 4b (add the 9 Build checks?) | ☐ add (recommended) ☐ leave out | ________ | ________ |
| Accepted evidence tier | ☐ T2 + T3 (as written) ☐ other: ________ | ________ | ________ |
| Student sessions required before submission | ☐ yes ☐ no | ________ | ________ |
| Release is submitted (all of section 5 met) | ☐ | ________ | ________ |

## History

- 17 Dec 2026, step 2b: notifications declared out of scope.
- 17 Dec 2026, step 2a: sign-in decided as option (i), real sign-in. It is blocked on Luke.
- 17 Dec 2026, step 4: the full standard was written.
