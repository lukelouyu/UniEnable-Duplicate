# 03 · Requirements traceability matrix (Stage 1 draft)

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

> **Superseded statuses:** the Status column and the counts directly below are the 16 Dec baseline. Current statuses: the update section at the end of this file and report 05.

Source of truth: `docs/REAL_USER_E2E.md` (61 checks). Each ID appears exactly once below.
The acceptance criteria are not repeated here; read them in the spec row with the same ID.

**Status rules used**
- **NOT RUN**: the check exists in the build but has not been executed as an acceptance check. Jest tests on a fake server do **not** count as execution: the Run rules need a phone, the reader settings and readback from a private Django.
- **BLOCKED**: the spec marks the check W and the feature isn't in the app, so it can't be tested. The missing capability is named, as the Run rules require.
- No check is PASS or FAIL yet.

**Environment codes:** Dv = physical compact Android with TalkBack + compact iPhone with VoiceOver, at default and maximum text, reader off and on · Dj = private disposable Django + independent `GET` readback · Ck = frozen clock, 27 Jan 2027 07:30 SGT, on app and server · U = consenting student or partner · Fx = fault injection in the test environment.

**Automation:** Partial = Jest covers some behaviour against fakes · None = nothing automated.

| ID | P | Feature | Existing tests (behaviour match) | Level | Automation | Needs | Main gap | Risk | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| UI01 | All | Layout at small width, max text | T-CARD-04, T-TAB-05, T-CARD-P1 (min not fixed heights) | Component | Partial | Dv | No real rendering, keyboard or clipping check | High | NOT RUN | — |
| UI02 | All | Reader order, labels, roles, ≥48 | T-A11Y-01, T-SHOW-01, T-TAB-01/03, T-TODAY-11 | Component | Partial | Dv | No focus order, modal focus trap or spoken output | High | NOT RUN | — |
| UI03 | All | Tap equivalents for swipes | none. Source has no swipe handlers (grep: no PanResponder/Swipeable/GestureHandler) | Static | None | Dv | Needs on-device check that reader gestures trigger no app swipe | Med | NOT RUN | — |
| AC01 | A | Guest use, offline start | T-INT-01, T-INT-08, T-AUTHUI-01/02 | Integration (fake) | Partial | Dv, Dj | Real offline, real recovery GET | High | NOT RUN | — |
| AC02 | C | Email validation on submit | T-PW-01, T-LOGIN-03, T-REG-02 | Unit/screen | Partial | Dv | Spec's four exact inputs not all tested; "spoken once" unverified | Med | NOT RUN | — |
| AC03 | B | Register, password length, duplicate | T-PW-02, T-MAUTH-02/03, T-REG-03/04 | Unit/screen | Partial | Dv | 7/8 boundary and uppercase+spaces duplicate in one flow | Med | NOT RUN | — |
| AC04 | B | Generic failure, double sign-in, relaunch | T-MAUTH-04, T-LOGIN-04/06, T-MAUTH-07 | Unit/screen | Partial | Dv | Relaunch-to-guest on device | Med | NOT RUN | — |
| AC05 | A/B | Device isolation | T-INT-13 (fake server) | Integration (fake) | Partial | Dj | Foreign PATCH/DELETE → 404 not checked against Django | **High (privacy)** | NOT RUN | — |
| AC06 | C | Missing device ID | T-ID-30, T-API-25, T-TODAY-M6-01 | Unit | Partial | Dj | Headerless GET/POST → 400 on Django | **High (privacy)** | NOT RUN | — |
| NA01 | A | Manual route, location denied | none | — | None | Fx, Dv | **Feature absent: campus map / routing** | High | BLOCKED | src grep: no map, route or facility code |
| NA02 | A | Step-free routing | none | — | None | — | Feature absent: route graph | High | BLOCKED | same |
| NA03 | A | Facilities and filter | none | — | None | — | Feature absent: facilities list | Med | BLOCKED | same |
| NA04 | A | Report a problem | none | — | None | — | Feature absent: reporting | Med | BLOCKED | same |
| NA05 | B | Sensory map | none | — | None | — | Feature absent: sensory map | Med | BLOCKED | same |
| NA06 | A | Stale lift status | none | — | None | — | Feature absent: lift status | High | BLOCKED | same |
| TK01 | C | Show phrase, flip | T-TALK-01, T-SHOW-01, T-FLIP-01, T-RPH-01 | Screen | Partial | Dv, Dj | Real rotation, partner readability, nine items from Django | Med | NOT RUN | — |
| TK02 | C | My phrase length, session only | T-PHR-04/05, T-MYP-01/02/04, T-APP-M2 | Unit/screen | Partial | Dv | Cold-restart clearing on device. W durable save part is BLOCKED (no server route) | Med | NOT RUN | — |
| TK03 | C | Speak / Stop / Back | T-SPK-01…05, T-ESP-01…07 | Service/screen | Partial | Dv | Real speech engine, "heard once" | Med | NOT RUN | — |
| TK04 | C | Me / Them chat | T-CHAT-01/02/06/07, T-CHATS-01 | Screen | Partial | Dv | Speaker announced per bubble, keyboard leaves Send reachable | Med | NOT RUN | — |
| TK05 | C | Listen, deny mic | none | — | None | U | **Feature absent: Listen / speech recognition** | High | BLOCKED | src grep: no microphone or recognition code |
| TK06 | C | Listen, mic allowed | none | — | None | U | Feature absent: Listen | Med | BLOCKED | same |
| TK07 | B/C | Spoken hints setting | none | — | None | Dv | Feature absent: Audio preferences | Med | BLOCKED | no such screen |
| TK08 | C | Clear conversation | T-CHAT-04/05 | Screen | Partial | Dv | Build part only. W Undo part BLOCKED (no Undo) | Low | NOT RUN | — |
| TK09 | C | Phrases offline / malformed | T-INT-11, T-INT-16, T-TALK-03/07 | Integration (fake) | Partial | Dv, Fx | Real offline and malformed 200 on device | Med | NOT RUN | — |
| NS01 | A | Add your classes | none | — | None | — | **Feature absent: NUSMods importer** | Med | BLOCKED | no importer code or endpoint |
| NS02 | All | Preview import | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS03 | B | Slide-mode import counts | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS04 | B | Re-import, replacements | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS05 | B | Calendar-mode counts | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS06 | C | Bad links | none | — | None | — | Feature absent | Med | BLOCKED | same |
| NS07 | B | Import conflict | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS08 | B | Edited vs source venue | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS09 | A | Interrupted commit | none | — | None | — | Feature absent | High | BLOCKED | same |
| NS10 | B | Remove / undo import | none | — | None | — | Feature absent | High | BLOCKED | same |
| DP01 | B | Today / Tomorrow / 7 days, scores | T-TODAY-01/03/04/12, T-DATE-04, T-ORD-*, T-FAKE-11 | Screen/unit | Partial | Dj, Ck, Dv | 225 / 96 / null and the date ranges not checked on Django | High | NOT RUN | — |
| DP02 | A | Add, done, reopen | T-INT-02/03/12, T-FLOW-01/02/03 | Integration (fake) | Partial | Dj, Dv | 121-char boundary in one flow; score 150 on Django | High | NOT RUN | — |
| DP03 | A | Set time, conflict | none | — | None | — | **Feature absent: set-time form** | Med | BLOCKED | AddTaskScreen has no start/end fields |
| DP04 | B | Time window too short | none | — | None | — | Feature absent: window form | Med | BLOCKED | same |
| DP05 | A | Weekly series | none | — | None | — | Feature absent: series | Med | BLOCKED | no series code |
| DP06 | A | Series edit scopes | none | — | None | — | Feature absent: series | Med | BLOCKED | same |
| DP07 | C | Search | none | — | None | — | Feature absent: search | Low | BLOCKED | no search screen |
| DP08 | B | Delete, Cancel, Undo | T-FLOW-04, T-INT-04 | Integration (fake) | Partial | Dj, Dv | Build Undo at 4.9 / 5.0 / 5.1 s on device; no DELETE sent. W 5 s variant BLOCKED | High | NOT RUN | — |
| DP09 | A | Pending delete commits | T-FLOW-05, T-INT-05 | Integration (fake) | Partial | Dj, Fx | Rejected DELETE restoring X; second-delete run | **High (data)** | NOT RUN | — |
| DP10 | B | 429 then retry | T-API-34, T-INT-09, T-ERR-12 | Unit/integration | Partial | Dj, Fx | Tomorrow + Must do, score 128 on Django | Med | NOT RUN | — |
| DP11 | B | Create response lost | T-API-40/44, T-INT-10 (Mark done, not create) | Unit | Partial | Dj, Fx | Lost create response: no duplicate | **High (data)** | NOT RUN | — |
| DP12 | A | Offline, slow, 500, malformed | T-INT-08/11, T-TODAY-11/12, T-API-39/40 | Integration (fake) | Partial | Fx, Dv | Plan preview faults; late response overwrite | High | NOT RUN | — |
| DP13 | B | Plan preview contents | T-RPLAN-01, T-INT-06, T-FLOW-06 | Integration (fake) | Partial | Dj, Ck | Exact times, energy 12, rounds: server logic, not checked here | High | NOT RUN | — |
| DP14 | B | Over budget | none in app; backend `test_plan_api` may cover | — | None (app) | Dj, Ck | 16/15 → 12/15 on Django | Med | NOT RUN | — |
| DP15 | B | Busy-ness gap warning | none in app | — | None (app) | Dj, Ck | `sensoryClose` boundaries 11:29/11:30/11:31 | Med | NOT RUN | — |
| DP16 | B | Strict quiet time | none | — | None | — | **Feature absent: strict quiet preference** | Med | BLOCKED | spec: no such API field |
| DP17 | B | Didn't fit, internal break | none in app | — | None (app) | Dj, Ck | 50 min in 14:00–14:50 → missed; 14:55 → fits | Med | NOT RUN | — |
| DP18 | B | Adopt twice, relaunch | T-INT-12, T-RPLAN-02 | Integration (fake) | Partial | Dj, Ck, Dv | Only flexible rows gain planned times on Django; PATCH clears | **High (data)** | NOT RUN | — |
| DP19 | B | Stale preview → 409 | T-INT-07, T-API-32, T-RPLAN-03 | Integration (fake) | Partial | Dj, Ck | Zero partial updates on Django | **High (data)** | NOT RUN | — |
| DP20 | B | Adopt response lost | none | — | None | Dj, Fx | Reconcile after lost response | High | NOT RUN | — |
| DP21 | All | Midnight, phone time zone | T-DATE-01/04/05 | Unit | Partial | Dv, Ck | Spec expects drift: `dates.ts` uses phone-local dates. Likely FAIL on a UTC phone | High | NOT RUN | — |
| DP22 | C | Nothing to plan | none found | — | None | Dj, Dv | Empty and fixed-only plan screens | Low | NOT RUN | — |
| FT01 | B | Silent private alert | none | — | None | Dv | **Feature absent: focus timer / notifications** | High (privacy) | BLOCKED | src grep: notifications are a not-built stand-in |
| FT02 | B | Alerts denied | none | — | None | Dv | Feature absent | Med | BLOCKED | same |
| FT03 | B | Pause / resume | none | — | None | Dv | Feature absent | Med | BLOCKED | same |
| FT04 | B | Four rounds | none | — | None | Dv | Feature absent | Med | BLOCKED | same |
| FT05 | B | Stale plan, timer | none | — | None | Dv | Feature absent | Med | BLOCKED | same |

## Counts (requirement level)

| Status | Count | IDs |
|---|---|---|
| PASS | 0 | |
| FAIL | 0 | |
| BLOCKED | 30 | NA01–06, TK05–07, NS01–10, DP03–07, DP16, FT01–05 |
| NOT RUN | 31 | UI01–03, AC01–06, TK01–04, TK08–09, DP01–02, DP08–15, DP17–22 |
| **Total** | **61** | |

Partial W parts tracked separately (not counted as separate checks): TK02 durable save, TK08 Undo, DP08 five-second variant. Their build parts stay NOT RUN.

## Update · 17 Dec 2026 (after execution)

The Status column above is the Stage 1 baseline. Current statuses are in `05-test-execution-results.md` and supersede it:

| Status | Count | IDs |
|---|---|---|
| PASS | 0 | |
| FAIL | 4 | UI01, TK04, DP01, DP02 |
| BLOCKED (feature absent) | 30 | unchanged from above |
| BLOCKED (environment or DEF-001) | 21 | UI02, UI03, AC01, AC05, AC06, TK01–03, TK08, TK09, DP08–10, DP13–15, DP17–19, DP21, DP22 |
| NOT RUN | 6 | AC02, AC03, AC04, DP11, DP12, DP20 |
| **Total** | **61** | |
