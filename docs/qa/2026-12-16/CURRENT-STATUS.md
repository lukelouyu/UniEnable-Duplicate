# Current status of all 61 checks · 17 Dec 2026 (authoritative)

**This file supersedes every status column and count in reports 03, 05, 08, 10 and PROGRESS.md.** Older sections in those reports are kept as history.

- **Spec:** `docs/REAL_USER_E2E.md`.
- **Status rule:** report 05. PASS needs both platforms, default and maximum text, with the reader off and on.
- **Build** — `feature/home-screen` at `c9dd467` plus uncommitted Home, DEF-001 through DEF-004 fixes and the revised Chat composer.

## Totals

| Status | Count |
|---|---:|
| PASS | 0 |
| FAIL | 0 |
| BLOCKED · product capability missing (W) | 30 |
| BLOCKED · environment or coverage incomplete | 31 |
| NOT RUN | 0 |
| **Total** | **61** |

Automated results are separate from acceptance. They don't change any status above:

- typecheck 0, lint 0
- Node 11/11
- Jest 565/565
- private Django acceptance 21/21

**Release recommendation: INSUFFICIENT EVIDENCE** (NO-GO lifted 17 Dec evening: DEF-004 fixed and verified on Android).

- DEF-004 (duplicate task after a lost create response) is fixed with an `Idempotency-Key`, and the Android rerun made one task. The transport still resends, but the owner ruled (17 Dec) that a resend which creates nothing new meets DP11's intent. The spec text is unchanged. Not deployed to the public API.
- Even with it fixed, the evidence is still insufficient: no iPhone, no screen reader, no physical phone, no student sessions.

## Evidence keys

- **R05** = report 05.
- **CL** = `../2026-12-17-clean-launch/README.md`.
- **PC** = `../2026-12-17-phase-c/README.md`.
- **"Android part matched"** means: Android 15 emulator, Expo Go, reader off, private Django, independent readback.

## Checks

| ID | Status | Type | Done so far | Still needed | Evidence |
|---|---|---|---|---|---|
| UI01 | BLOCKED | Env | Keyboard and tabs at text 1.0 and 2.0. Home at max text | Max text on all screens, physical phones, iPhone. OBS-03 | CL, R05 |
| UI02 | BLOCKED | Env | Labels, roles, ≥48 dp from dumps | TalkBack and VoiceOver focus order, modal focus, announcements | R05, report 07 |
| UI03 | BLOCKED | Env | Static: no swipe handlers | Reader gestures on phones | R05 |
| AC01 | BLOCKED | Env | Android part matched (fresh guest, API unreachable, recovery) | Real airplane mode, iPhone, reader, max text | PC |
| AC02 | BLOCKED | Env | Android part matched (Sign in form). Was NOT RUN | Reader "spoken once", Create-account variants, iPhone | PC |
| AC03 | BLOCKED | Env | Android part matched. Was NOT RUN | iPhone, reader | PC |
| AC04 | BLOCKED | Env | Android part matched, no credentials stored. Was NOT RUN | iPhone, reader | PC |
| AC05 | BLOCKED | Env | Phone B + harness A isolation, foreign PATCH/DELETE 404 | Two physical phones, iPhone | PC |
| AC06 | BLOCKED | Env | Android part matched (zero scoped requests, draft kept, restore) | iPhone, reader | PC |
| NA01–NA06 | BLOCKED | **W** | — | Campus map, routing, facilities, reporting, sensory map, lift status | report 03 |
| TK01 | BLOCKED | Env | Android reader-off part | Rotation and readability on phones, reader | R05 |
| TK02 | BLOCKED | Env | Android reader-off part | Phones, reader. W durable save separate | R05 |
| TK03 | BLOCKED | Env | Audio logs | Heard by ear, phones, reader | R05 |
| TK04 | BLOCKED | Env | Me/Them send with keyboard at 1.0 and 2.0 | Speaker announced per bubble (reader), phones | CL |
| TK05–TK07 | BLOCKED | **W** | — | Listen / speech recognition, audio preferences | report 03 |
| TK08 | BLOCKED | Env | Android reader-off part | Phones, reader. W Undo separate | R05 |
| TK09 | BLOCKED | Env | Offline (16 Dec) and malformed 200 (PC) matched | iPhone, reader | PC, R05 |
| NS01–NS10 | BLOCKED | **W** | — | NUSMods importer | report 03 |
| DP01 | BLOCKED | Env | Android part matched incl. delayed-response race | W swipe, iPhone, reader, max text | PC |
| DP02 | BLOCKED | Env | Android part matched (validation, 1 POST, Done/Reopen) | iPhone, reader, max text | PC, CL |
| DP03–DP07 | BLOCKED | **W** | — | Set-time form, window form, series, search | report 03 |
| DP08 | BLOCKED | Env | Cancel/Undo basics (R05) | Precise 4.9 / 5.0 / 5.1 s needs a scripted clock. W 5 s variant | R05 |
| DP09 | BLOCKED | Env | Android part matched incl. Done with rejected DELETE | iPhone, reader | PC |
| DP10 | BLOCKED | Env | Android part matched (429, draft kept, one retry, score 128) | W Review draft, iPhone | PC |
| DP11 | BLOCKED | Env | Rerun after DEF-004 fix: transport resent (201, then 200 replay), **1 row**, listed once. Owner ruled (17 Dec) that an idempotent resend meets step 1's intent. Was FAIL | iPhone; reader; default and max text | PC (`DP11-rerun/`) |
| DP12 | BLOCKED | Env | Offline (16 Dec), delay, 500 and malformed on GET and preview matched | iPhone, reader | PC, R05 |
| DP13–DP15 | BLOCKED | Env | API half on Django | Device halves, phones | R05 |
| DP16 | BLOCKED | **W** | — | Strict quiet-time preference | report 03 |
| DP17–DP19 | BLOCKED | Env | API half on Django | Device halves, phones | R05 |
| DP20 | BLOCKED | Env | Lost adoption response replayed by the transport. Committed plan correct and once. Was NOT RUN | Error and reconcile path, unreachable while the transport resends. iPhone | PC |
| DP21 | BLOCKED | Env | 8 SGT/UTC rollover scenarios on a clean launch | Jan 26 harness preview and 09:07 on device, iPhone, reader | CL |
| DP22 | BLOCKED | Env | API half | Device half, phones | R05 |
| FT01–FT05 | BLOCKED | **W** | — | Focus timer and notifications | report 03 |

Check count:

- **W rows:** 30 checks (NA 6, TK05–07 3, NS 10, DP03–07 5, DP16 1, FT 5).
- **Other rows:** 31 checks (UI 3, AC 6, TK01–04 4, TK08–09 2, DP01–02 2, DP08–12 5, DP13–15 3, DP17–19 3, DP20–22 3). All 31 are BLOCKED · Env.
- **Total:** 30 + 31 = 61.

## Open defects and observations

- **DEF-004** · High · **fixed, verified on Android (17 Dec)**. Server dedupes `POST /api/activities` by `Idempotency-Key`; the app sends a fresh key per Save. Not yet deployed to the public API (Luke).
- **DEF-001, DEF-002, DEF-003**: fixed, verified on a clean launch. See CL.
- **OBS-01**: unconfirmed, not seen in the 17 Dec runs.
- **OBS-02**: planner shows "Priority 24" for a null score. Cause found. Needs an owner decision.
- **OBS-03** — Send stayed visible at 1.0 and 2.0 in the [two-message retest](../2026-12-17-cold-verification/README.md). Check longer threads and unsent drafts. At 2.0, reaching Back and the speaker controls required scrolling.

## Remaining manual work

Do these in order:

1. Deploy the backend change (migration 0005) before the app change ships. The owner accepted an idempotent resend for DP11.
2. Owner decisions on OBS-02 and OBS-03.
3. People with phones, using report 11: physical Android with TalkBack and an iPhone with VoiceOver, at default and maximum text, for every BLOCKED · Env row.
4. DP08 precise Undo timing with a scripted clock.
5. Consented student sessions.
6. W features are product work, not QA.
