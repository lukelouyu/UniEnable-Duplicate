# UniEnable 2.0 · Real-user mobile E2E suite

**61 checks.** For a short Claude run, load Run rules, one persona, only the named seeds and the requested rows. Use `UI` for shared checks, `AC` for account, `NA` for navigation, `TK` for Talk, `NS` for sync, `DP` for planning and `FT` for focus. Return only `ID / build / OS / result / actual vs expected / evidence`. All cases start **Not run**.

## Run rules

- **Build** (unmarked) targets Expo `4bed30b` and [Django contract](../API.md). **W** targets the [31-slide walkthrough](../startingkit/design/source/UniEnable-UI-Accessibility-v12.pptx) or a requested extension. Test W on a feature build with controlled fixtures. If absent, mark **Blocked** and name the missing capability. A prototype can establish layout only. Mock outcomes never prove server persistence or OS delivery.
- Invite students who use the relevant access methods. Obtain consent, give only the goal below, let them use their preferred controls, and allow breaks. Observe independent completion, retries, assistance and where they stop. Then replay the numbered checks with synthetic data. Use a consenting conversation partner. No real routes, reports to campus staff, credentials or student records.
- Test a compact iPhone with VoiceOver and a compact Android with TalkBack. Record model, OS, build, text size, reader, permissions and clock. Repeat at default and maximum system text with reader off/on. Use physical phones for speech, permissions, interruptions and locked delivery.
- Use a private disposable Django environment. Set `EXPO_PUBLIC_API_URL` to its origin before launch and verify the destination. Freeze app and test server at **Wed 27 Jan 2027 07:30 Asia/Singapore (SGT, UTC+8)** unless specified. Advance both clocks for timed cases. Use real elapsed time for notification delivery. Start each variant from a clean snapshot plus named seeds. Restore after each run.
- Pass only if the user outcome, shared checks and independent readback agree. Mark **Fail** with first divergent step and redacted screenshot, focus transcript or request trace. Block release of the affected flow for data leakage/loss, unsafe directions, inaccessible essential actions or silent corruption. Track W gaps separately.

### Shared checks on every screen

| ID / persona | Setup | Actions | Expected UI and evidence |
|---|---|---|---|
| UI01 All | Small width, max text, longest valid values | 1 Open keyboard. 2 Submit invalid then valid input. 3 Compare loading, error, success and return screenshots at the same scroll and keyboard position. | Zero overlaps, clipping, off-screen actions or unintended field shifts. Compare input bounds before/after errors. Wrapping and vertical scrolling work. Safe areas, keyboard and tabs never obscure focus. |
| UI02 All | Reader on | 1 Traverse forward and back. 2 Activate each control. 3 Open a dialog, cancel, then trigger an error. | Back/title → content and fields in visual order → actions → tabs. Modal confines focus and returns it to trigger. Error announced once with affected field and correction. No hidden/duplicate stops. Each button has a meaningful label, role and height ≥48 logical units. Selected, disabled, busy and done states have words or icons and spoken equivalents. |
| UI03 All | Reader off, then on | 1 List every app swipe action. 2 Repeat using visible tap controls alone. 3 Activate equivalents with reader gestures. | Same destination, selected state and request count. No gesture-only date change, reveal, dismissal or delete. Reader navigation never triggers an app swipe. Record missing equivalents by screen. |

## Personas and semester seeds

Fictional course selections for **NUS AY 2026/27 Semester 2**. Times are SGT. L = lecture, T = tutorial, Lab = laboratory. Use the individual case fixtures for isolated runs.

| Persona and access | Weekly timetable sample | Goal to give the student |
|---|---|---|
| **A** · Computer Engineering, wheelchair user, prefers taps | CG3207 L01 Mon 18–21 LT6, Lab02 Thu 14–17 E4A-04-08. CS2113 T8 Thu 10–11 COM1-0210, L1 Fri 16–18 LT19 | “Get to Thursday’s lab without stairs. Check the lift, report a problem and find another option.” |
| **B** · Neurodivergent student, low energy, sound sensitive | CG3207 L01 Mon 18–21, Lab01 Tue 18–21 E4A-06-03. CS2113 T5 Wed 10–11 COM1-0210, L1 Fri 16–18 LT19 | “Fit your work around tutorial at 12 of 15 Effort. Leave 30 quiet minutes between busy activities. Take a silent, private break.” |
| **C** · Computing student, hard of hearing, uses text and speech output, mic denied | CS2106 T05 Mon 15–16, Lab07 Tue 14–15, L1 Wed 10–12. CS2105 T09 Thu 11–12, L2 Fri 14–16 online | “Ask a classmate for directions, show your usual phrase and get a written reply without recording.” |

**First pass with students.** Keep state throughout each journey. A starts as guest → opens Thursday's lab → checks facilities → reports a closed lift → requests an alternative (AC01, NA01–04). B starts with Day → previews → adopts → focuses on Z → opens break alert (DP13, DP18, FT01). C shows a phrase → saves custom text → speaks → declines listening → swaps typed replies (TK01–05). Run destructive, failure and boundary variants separately.

Course snapshot from NUSMods [CS2113](https://api.nusmods.com/v2/2026-2027/modules/CS2113.json), [CG3207](https://api.nusmods.com/v2/2026-2027/modules/CG3207.json), [CS2106](https://api.nusmods.com/v2/2026-2027/modules/CS2106.json) and [CS2105](https://api.nusmods.com/v2/2026-2027/modules/CS2105.json). Freeze these selections for regression. Timetables may change.

### Mock inputs only

These are test harness inputs, never activity request bodies. Bind A/B/C to separate installations using each app-generated `X-Device-Id` in the private test environment. Use `qa-a@example.test`, `qa-b@example.test` and `qa-c@example.test` for mock registration.

```json
{
  "term":"2026-2027/2","zone":"Asia/Singapore",
  "week1":"2027-01-11","week7":"2027-03-01","lastFriday":"2027-04-16",
  "recess":["2027-02-20","2027-02-28"],
  "holidays":["2027-02-06","2027-02-07","2027-02-08","2027-03-10","2027-03-26"],
  "earlyClose":{"2027-02-05":"14:00"},
  "series":{"name":"CG3207 L01 LT6","weekday":"Monday","startTime":"18:00","endTime":"21:00","demand":"HIGH","weeks":[1,2,3,4,5,6,7,8,9,10,11,12,13],"expectedDates":["2027-01-11","2027-01-18","2027-01-25","2027-02-01","2027-02-15","2027-03-01","2027-03-08","2027-03-15","2027-03-22","2027-03-29","2027-04-05","2027-04-12"]},
  "links":{
    "A":"https://nusmods.com/timetable/sem-2/share?CG3207=LEC:01,LAB:02&CS2113=LEC:1,TUT:8",
    "B":"https://nusmods.com/timetable/sem-2/share?CG3207=LEC:01,LAB:01&CS2113=LEC:1,TUT:5",
    "C":"https://nusmods.com/timetable/sem-2/share?CS2106=LEC:1,LAB:07,TUT:05&CS2105=LEC:2,TUT:09",
    "S5":"https://nusmods.com/timetable/sem-2/share?CS2113=LEC:1,TUT:5",
    "same":"https://nusmods.com/timetable/sem-2/share?CS2113=TUT%3A5%2CLEC%3A1",
    "S1":"https://nusmods.com/timetable/sem-2/share?CS2113=LEC:1,TUT:1",
    "wrongTerm":"https://nusmods.com/timetable/sem-1/share?CS2113=LEC:1,TUT:5",
    "badGroup":"https://nusmods.com/timetable/sem-2/share?CS2113=LEC:1,TUT:99",
    "empty":"https://nusmods.com/timetable/sem-2/share",
    "foreign":"https://example.test/timetable/sem-2/share?CS2113=LEC:1"
  },
  "exam":{"course":"CS2113","start":"2027-05-03T01:00:00Z","minutes":90,"venue":null},
  "map":{"site":"Building A","level":1,"verified":false,"lastChecked":null,"lift":"closed","toilet":"open","quietRoom":"open","simulatedDb":{"09:00":54,"12:00":67,"15:00":52}},
  "report":{"facility":"A-L1-lift","issue":"Door does not open"},
  "custom":{"group":"Talking","text":"Please face me and type the room number."}
}
```

**Calendar mode.** Expand each chosen weekday once per teaching week, W1–6 then W7–13. Lectures and CG3207 labs start W1, other shown groups W3. Skip recess, holidays and sessions after the 5 Feb cutoff. Keep exams separate. No invented makeups. Follow the [NUS calendar](https://nus.edu.sg/registrar/docs/default-source/calendar/ay2026-2027.pdf#page=1) and [Singapore holidays](https://www.mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027).

**Slide mode** (20–21 only). Reproduce the example with 12 Fridays (skip 26 Mar only), 10 Wednesdays (skip 10 Mar) and exactly 10 replacement Thursdays (fixture omits W8). This deliberately ignores the early closure. Calendar mode instead yields 11 Fridays and 11 eligible Thursdays. Never hard-code the slide counts in the importer.

### Django seeds

Paths below omit `/api`. Use `Content-Type: application/json` and the matching device header for activities, plan and adoption. **POST each named value separately** to `/activities`. Store returned `item.id` by key in the harness. Never send keys, generated fields or the outer object. **Day = F + X + Y + Z** for B. Use L or I separately for the clash. Short is invalid form input. For a full semester convert each expanded occurrence to L’s shape, keeping venue in the name. This seeds fixed times only. Sync ownership requires the W importer.

```json
{
  "F":{"name":"CS2113 T5 COM1-0210","date":"2027-01-27","startTime":"10:00","endTime":"11:00","demand":"MEDIUM","energy":3,"sensory":4},
  "X":{"name":"Debug CG3207","date":"2027-01-27","startTime":"08:00","endTime":"10:00","durationMin":25,"demand":"HIGH","energy":4,"sensory":2,"urgency":5,"importance":5,"commitment":4},
  "Y":{"name":"Team demo","date":"2027-01-27","startTime":"11:00","endTime":"13:00","durationMin":25,"demand":"MEDIUM","energy":3,"sensory":5,"urgency":4,"importance":3,"commitment":3},
  "Z":{"name":"PRIVATE-73 review","date":"2027-01-27","startTime":"14:00","endTime":"16:00","durationMin":50,"demand":"LOW","energy":2,"sensory":1,"urgency":2,"importance":3,"commitment":null},
  "H":{"name":"Extra practical","date":"2027-01-27","startTime":"17:00","endTime":"18:00","demand":"HIGH","energy":4,"sensory":2},
  "L":{"name":"CS2113 L1 LT19","date":"2027-01-29","startTime":"16:00","endTime":"18:00","demand":"HIGH"},
  "I":{"name":"Internship shift","date":"2027-01-29","startTime":"15:30","endTime":"17:30","demand":"MEDIUM"},
  "Short":{"name":"Assignment","date":"2027-01-27","startTime":"10:00","endTime":"10:30","durationMin":90,"demand":"MEDIUM"}
}
```

For A’s journey seed `{"name":"CG3207 Lab02 E4A-04-08","date":"2027-01-28","startTime":"14:00","endTime":"17:00","demand":"HIGH"}`. For the Monday series, POST only `name,date,startTime,endTime,demand` once per expected date. Compare the importer’s independently generated set against all 12 dates.

**Readback** means refresh the UI and independently `GET /activities?from=2027-01-27&to=2027-01-27` → `{items}`, adapting the inclusive range for each case. Compare IDs, fields, counts and untouched records. Successful creates/patches return `{item}`. Errors return `{error}`. Inject faults in the test environment. Avoid automatic retries and stay below 30 changes/minute and 500 activities/device.

## Account Access · slide 3

| ID / persona | Preconditions and input | User actions | Expected UI | Expected API or state |
|---|---|---|---|---|
| AC01 A | Fresh install, offline | 1 Launch. 2 Open Account and go Back. 3 Open Talk and type a reply. 4 Reconnect and retry Today. | Guest can use both tabs. Task error clears to an honest empty list. W welcome also offers Continue as guest. | No auth HTTP. Scoped GET → `items:[]` on recovery. |
| AC02 C | Sign in and Create account, valid disposable password | 1 Try blank, `qa-c@`, `a b@example.test` and `a@@b.test`. 2 Submit each. 3 Correct email. | Validate on submit. Plain example below form, spoken once. Both fields stay in place, password masked, input retained. Valid address clears error. | Invalid attempts never invoke auth. Current accounts are in memory only. |
| AC03 B | New mock account | 1 Register with 7 then 8 characters. 2 Sign out. 3 Register same email uppercase with outer spaces. 4 Choose Sign in instead. | Short password rejected. Valid registration signs in once. Duplicate prompts sign-in with retained email. | One normalized account. Mock duplicate error 409. No credentials in logs or storage. |
| AC04 B | AC03 account, same session | 1 Try wrong password and unknown address. 2 Sign in correctly twice rapidly. 3 Relaunch. | Same generic failure for both attempts. One sign-in. Relaunch returns to guest. | Mock 401 for both failures. Device ID survives session reset. No claim of Django login. |
| AC05 A/B | A has X, B has Y | 1 Refresh both. 2 Preview and adopt each plan. 3 In harness PATCH and DELETE A’s X using B. 4 Reopen both. | Each sees only its own list and plan. Neither task changes after step 2. | Different stable headers. Foreign operations each 404. No cross-device IDs in plan or adoption response. |
| AC06 C | Simulate unavailable device ID, then strip header in isolated API test | 1 Load Today and Talk. 2 Attempt add. 3 Restore ID and retry. | Explain task failure, retain input. Public phrases remain usable. | Client sends zero scoped requests without valid ID. Headerless activity GET/POST → 400. `GET /phrases` omits ID per [client](../apps/mobile/src/api.ts). |

## Campus Navigation & Sensory Map · slides 4–5 · all W

Use mock facilities and a route graph only. No campus endpoint is defined. Verified variants below are synthetic.

| ID / persona | Preconditions and input | User actions | Expected UI | Expected API or state |
|---|---|---|---|---|
| NA01 A | Location denied, map fixture | 1 Use my location. 2 Enter Campus gate → Lecture hall manually. 3 Enable Step-free route and Find route. | Manual entry works. Access unverified warning, directions withheld. Alternatives and Back reachable. | No location sent. No path promoted to verified. |
| NA02 A | Verified test graph with stairs, steep slope, open lift and ramp | 1 Enable Step-free and Quiet. 2 Find route. 3 Close lift and refresh. 4 Remove ramp. | Exclude stairs and steep slope even if quieter. Recalculate via ramp, then explain no verified route. Never silently relax Step-free. | Each result matches latest graph and options. Closed lift and obsolete paths absent. |
| NA03 A | Map fixture | 1 Find facilities. 2 Inspect Lift. 3 Filter Open now. 4 Inspect toilet and quiet room. | Level 1, lift closed, others open. Open filter excludes lift. All show access unverified and no last check. No directions. | Filter returns two IDs. Opening hours never change verification. |
| NA04 A | Lift detail, report fixture, mock 500 then success | 1 Report a problem. 2 Submit. 3 Review retained issue and retry. 4 Reopen lift. | Failure visible, then one acknowledgement. Status remains unverified. | One accepted report for A-L1-lift. No auto-verification or real contact. |
| NA05 B | Simulated map | 1 Compare Entrance at morning, noon and afternoon via list and map. 2 Plan a quieter route. | 54 → 67 → 52 dB. Quietest 15:00. Icons, words and reader agree. Simulation clearly marked. | Same site and time in both views. Quiet option selected. No measured-data claim. |
| NA06 A | Previously open lift, status timeout | 1 Refresh. 2 Try routing. 3 Retry with closed response. | Stale or unknown clearly marked. Cannot rely on lift. Closed after retry. | No fabricated open state or stale directions. |

## Communication / Talk · slides 6–8

| ID / persona | Preconditions and input | User actions | Expected UI | Expected API or state |
|---|---|---|---|---|
| TK01 C | Mic denied, [nine phrases](../startingkit/design/phrases.json) | 1 Open Talk → I need help. 2 Flip to show them. 3 Partner reads. 4 Flip back. | “I need assistance.” in full. Only message rotates 180°. Controls remain reachable. No automatic message playback. | Public `GET /phrases` → nine items. Display uses `text`, card uses `label`. No recording. |
| TK02 C | Custom fixture | 1 + My phrase. 2 Try spaces and 201 characters, then 200. 3 Save and show. 4 Repeat with custom. 5 Switch tabs and reopen. | Invalid lengths explained. Valid text wraps without truncation. Talking group and saved phrase recoverable this session. | Each valid save adds one memory item. Cold restart clears it. **W** durable save requires scoped server readback after restart and absence on A. |
| TK03 C | Mic denied, custom open | 1 Speak. 2 Stop mid-message. 3 Speak again then Back. 4 Repeat with speech unavailable. | Partner hears exact text once per request. Stop and Back silence it. Failure leaves readable, flippable text. | Device speech only. No mic request or transcript upload. |
| TK04 C | Open chat, mic denied | 1 Me sends “Which room?” 2 Hand phone over. 3 Them types “Room 210.” 4 Try blank Send. 5 Back and reopen. | Correct labels, order and speaker announced per bubble. Blank disabled. Keyboard leaves Send reachable. History intact. | Two messages in RAM, no HTTP. Cold restart clears chat. |
| TK05 C W | Fresh mic permission, consenting partner | 1 Speak question. 2 Listen to reply → Deny. 3 Type a reply as Them. 4 Repeat via Choose a phrase. | Permission requested only on Listen. Both exits work, prior exchange intact. No repeated prompts. Speak still works. | Zero capture, recognition or audio transfer after denial. |
| TK06 C W | Separate consented run, mic allowed | 1 Listen to partner saying “Room 210.” 2 Stop. 3 Read reply. 4 Revoke permission and retry. | Visible listening indicator, one matching Them transcript, typed fallback on revocation. | Capture stops on Stop, Back or revocation. No replay or duplicate messages. |
| TK07 B/C W | Audio help → Audio preferences | 1 With reader off, enable spoken hints and focus Speak. 2 Turn hints off. 3 Enable reader and refocus. 4 Activate Speak. | One control hint when on, none when off. Reader still announces label once. Only explicit Speak plays message to partner. | No speech queued after disabling hints. No recording or message write. |
| TK08 C | TK04 history | 1 Clear conversation → Keep it. 2 Confirm clear. 3 Reopen. | Cancel retains both. Current confirmation warns irreversible, then empty. **W** Chat options → Clear → Undo restores both in order. | Only chat memory changes. Phrases intact. |
| TK09 C | Custom already saved, phrases offline then malformed 200 | 1 Return to Talk. 2 Use custom and chat. 3 Retry with valid data. | Clear load error, local session tools still work, nine defaults return once. | No invalid cards rendered, one GET per retry. |

## NUSMods Sync · slides 19–23 · all W

Set both clocks to 10 Jan 2027 for full-term imports. Use mock preview, confirmation and readback. Django has no documented import or series endpoint. Track source, term, course, type, group and date in the fixture store. Compare before/after sets. Keep pasted links out of persistent phone storage.

| ID / persona | Preconditions and input | User actions | Expected UI | Expected API or state |
|---|---|---|---|---|
| NS01 A | Empty timetable | 1 Skip setup. 2 Return via Settings → Add your classes. 3 Pick Semester 2 without a link. 4 Try Add manually. | Import optional. Explain why a full Share/Sync link is needed. Manual path usable. | No guessed classes or writes. |
| NS02 All | Calendar mode, own link | 1 Paste. 2 Preview. 3 Compare to persona. 4 Cancel. | Correct days, venues, leading zeros and online class. No W1 tutorials, recess or holiday classes. | Parse selected groups only. No commit on preview or cancel. |
| NS03 B | Slide mode, S5, exams on | 1 Preview. 2 Check skips. 3 Confirm twice rapidly. 4 View timetable. | 12 lectures + 10 tutorials, skip 10 and 26 Mar. Exam 3 May 09:00–10:30 SGT, venue pending. | Exactly 23 distinct imported rows, one exam. Exams off in a fresh run → 22. |
| NS04 B | NS03 plus manual X | 1 Paste same. 2 Re-import S1. 3 Keep current, then repeat and confirm. | Equivalent encoded link gives no changes. Compare T5 Wed 10:00 → T1 Thu 11:00. Show 10 replacements. | Cancel unchanged. Confirm removes 10 old and adds 10 new. Lecture, exam and X IDs intact. Repeating S1 adds zero. |
| NS05 B | Calendar mode, S5 → S1 | 1 Preview S5 with exam. 2 Confirm. 3 Sync S1. 4 Inspect week 8. | S5 excludes 5 Feb afternoon, 10 Mar and 26 Mar. T1 includes Thu 11 Mar. | 11 L + 10 T + 1 exam → 11 L + 11 T + 1 exam. One extra tutorial accounted for. |
| NS06 C | Existing C timetable | 1 Try empty, foreign, wrongTerm, badGroup, then `CS2113=LEC:1,TUT:` in S5. 2 Correct and preview. | Specific link, semester or group correction. Prior schedule remains available. | Never fetch foreign host. No partial import or deletion. |
| NS07 B | Only I on Fri 29 Jan | 1 Import S5. 2 Review conflict. 3 Move shift to 18:00–20:00. 4 Preview and confirm. | Names shift and LT19 lecture, shows overlap 16:00–17:30. Adjacent intervals allowed. | Zero imported rows before resolution. Then one batch plus edited manual shift. |
| NS08 B | Imported lecture manually moved to QA-R1, source now QA-R2 | 1 Sync. 2 Compare. 3 Try Cancel, Keep yours and Use NUSMods version on fresh copies. | Both versions visible. No silent overwrite. | Resulting venue R1, R1, R2 respectively. One lecture, unrelated rows identical. |
| NS09 A | Existing timetable, source timeout then interrupted commit | 1 Preview. 2 Retry or add manually. 3 On fresh run interrupt confirmation. 4 Reopen and reconcile before retry. | Failure explains next action. Never claim success on unknown outcome. | Preview failure leaves baseline. Commit resolves to old or complete new set, never partial or duplicated. |
| NS10 B | NS03 plus manual X | 1 Manage NUSMods. 2 Cancel removal. 3 Confirm removal. 4 Undo. | Scope lists only imported classes and exam. X always visible. | Imported counts 23 → 23 → 0 → 23. Preserve group, dates and source. X unchanged. |

## Daily Planning & Focus Timer · slides 9–18, 24–30

**Preview** = Plan my day → `POST /plan` with `{"date":"2027-01-27","preferences":{"energyBudget":15}}` (empty preferences also default to 15). **Adopt** = Use this plan → `POST /plan/adopt` with same date and budget plus `items` copied from preview using only `id,start,end`. No phone persistence of drafts, activities or plans.

| ID / persona | Preconditions and input | User actions | Expected UI | Expected API or state |
|---|---|---|---|---|
| DP01 B | Day + L | 1 Tap Today → Tomorrow → 7 days. 2 Repeat quickly with delayed Today response. 3 W repeat by swiping. | Today shows X, Y, Z under Do next and F in Schedule. Tomorrow empty. Week includes L. No stale results. | Inclusive GET ranges Jan 27, Jan 28, Jan 27–Feb 2. Scores `urgency² × (importance + commitment)` = 225, 96, null for X,Y,Z. |
| DP02 A | Empty | 1 Add activity. 2 Try blank and 121 characters. 3 Save “Read chapter 3” with defaults, double-tap. 4 Mark done then reopen. | Invalid blocked. One new card moves to Done then returns. | One POST today 08:00–22:00, 30 min, MEDIUM, score 150. PATCH `completed` true then false on same ID. |
| DP03 A W | L seeded | 1 Set time for I. 2 Try equal and reversed times. 3 Correct to 18:00–20:00. 4 Skip ratings. | Show conflict and existing interval, require end after start, preserve form. Adjacent save succeeds. | No invalid writes. One fixed item without `durationMin`. Missing priority inputs → null score. |
| DP04 B W | Empty, Short | 1 Any time in a window → 90 min in 10:00–10:30. 2 Extend to 18:00. 3 Review and save. | Explain only 30 min available and offer both corrections. Summary reserves 90 min of work plus applicable breaks. | First submit sends nothing. One corrected POST. Remaining window stays available. |
| DP05 A W | Manual sample CG3207 Mon 18 Jan 09:00–11:00, independent of real lecture | 1 Repeat W3–5. 2 Preview and confirm. 3 Repeat with W6–7. | Jan 25, Feb 1 added. Feb 8 skipped. Feb 15 then Mar 1, no Feb 22. | Four new occurrences, original intact. No writes on preview. |
| DP06 A W | DP05 series | 1 Select Feb 1. 2 Edit time or delete with each scope on reset copies. 3 Undo deletion. | This class, this and later, whole series clearly distinguished. | Affected counts 1, 3, 5 respectively. Undo restores exact set. Other activities untouched. |
| DP07 C W | L and X | 1 Search LT19 today. 2 Widen to 7 days. 3 Open match. 4 Try nonsense then clear filters. | Empty state offers wider range. L opens. Clear restores list. | Read-only. Correct dates and IDs, no mutation. |
| DP08 B | Adopted Day, Z | 1 Delete activity → Cancel. 2 Confirm. 3 On independent runs tap Undo at 4.9, 5.0 and 5.1 seconds after banner. | Cancel preserves Z. **Build** Undo stays available at all three times while on Today. **W** five-second variant restores before expiry only. | Build sends no DELETE on Undo. Same ID, completion and planned times. W test clock uses `elapsed < 5s`, then removal final once. |
| DP09 A | X and Y, current [Today flow](../apps/mobile/src/screens/TodayFlow.tsx) | 1 Confirm deleting X. 2 Separately try Done, leaving tab, planning or deleting Y. 3 Refresh. 4 Repeat Done with rejected DELETE. | First pending removal commits. Only Y offers Undo in second-delete run. Failure restores X after reload with plain warning. | One DELETE X → `{"deleted":true}`. Before planning, X gone. Rejected write leaves X. |
| DP10 B | Tomorrow + Must do, “Review slides”, inject 429 then success | 1 Save. 2 Inspect draft. 3 Wait per message. 4 Retry once. | Name and choices intact, no success on failure. W Review draft returns to populated fields. | First write rejected, no automatic resend. One item Jan 28, score 128. |
| DP11 B | Drop create response after commit | 1 Save once. 2 Wait beyond 8 s. 3 Check list before retry. | Uncertain status explains how to verify. Input retained until leaving. No duplicate success. | One POST, GET finds one matching ID. Never replay automatically. |
| DP12 A | Activity GET and preview separately | 1 Inject offline, >8 s delay, 500 and malformed 200 in turn. 2 Restore. 3 Try again. | Loading ends with plain recoverable error, never false empty or saved. Retry shows valid state. | No adoption, no retry loop. Late response cannot overwrite new data. |
| DP13 B | Day | 1 Preview. 2 Read reasons and warnings. 3 Back and refresh. | Effort 12/15. X 09:00–09:25 in peak hours, F unchanged, Y 11:30–11:55. Z 14:00–14:55 includes two 25-min rounds separated by 5 min. | `energy=12`, `overBudget=false`, `sensoryClose=false`. Three flexible items, four rounds, zero missed. Preview leaves planned fields untouched. |
| DP14 B | Day + H | 1 Preview. 2 Move H to tomorrow in fixture. 3 Replan. | Effort 16/15 with warning, then 12/15 without it. No silent deletion. | `overBudget` true → false. Control with H Effort 3 gives 15/15, false. |
| DP15 B | F + X + Y converted to Set time by omitting duration, end 12:00 | 1 Start Y at 11:29, 11:30, 11:31 on separate runs. 2 Preview. 3 Repeat 11:29 with Y Busy-ness 3. | Warn only at 29 minutes when both ratings ≥4. Measure end to start. Never move fixed events. | `sensoryClose` true, false, false, false. Verify Busy-ness 4 and 5 both count. |
| DP16 B W | Strict quiet-time preference, Day, narrow Y to 11:15–11:40 | 1 Preview. 2 Inspect conflict. 3 Extend end to 12:00. 4 Adopt corrected plan. | Strict mode leaves Y unplaced with fix. Then Y starts 11:30 or later, preceding 30 min free of work. | No invalid strict adoption. Current API only penalizes small gaps and can return `sensoryClose=true`. Do not send an invented strict field. |
| DP17 B | Day, Z window 14:00–14:50 | 1 Preview. 2 Inspect Didn’t fit. 3 Extend to 14:55 and retry. | Fifty work minutes need a five-minute internal break. Z remains editable, then fits. | Z in `missed` with reason, then exactly once in `items`. No overlapping slots. |
| DP18 B | DP13 preview | 1 Adopt twice rapidly. 2 Relaunch. 3 Harness PATCH Z duration to 25. | One Plan saved result. Persisted times visible. Changed Z needs replanning. | One adopt → all four day items. Only flexible rows gain `plannedStart/End` matching preview. Windows unchanged. PATCH clears Z’s planned times. |
| DP19 B | Fresh preview per variant | 1 Change X duration externally or advance past first start. 2 Adopt. 3 Make a new plan. | Explain changed tasks or passed time. Prevent reuse of stale preview. | 409 with message, zero partial updates. Fresh preview reflects change and current SGT time. |
| DP20 B | Valid preview, adoption response lost | 1 Adopt. 2 Inspect error and review. 3 Refresh Today before resending. | No false confirmation. Can reconcile or replan. | Compare GET to preview. If committed, exact planned times once. If rejected, prior plan intact. |
| DP21 All | Device zone SGT then UTC, identical instants | 1 Launch at `2027-01-26T15:59Z`. 2 Advance to `16:00Z` and reopen. 3 Preview Jan 26 via harness. 4 Plan Jan 27 at 09:07 SGT. | Campus date should roll Jan 26 → 27 on both phones. Record drift separately because [current UI](../apps/mobile/src/dates.ts) uses phone-local dates. | SGT range changes at midnight. Past date → 400. No new start before 09:07. No double UTC conversion. |
| DP22 C | Empty then fixed-only F | 1 Open Plan my day in each state. 2 Return to Today. | Explain nothing flexible to plan. No adoption action. F stays visible. | Empty `items` and `missed`. No writes. |

### Focus Timer · all W

Use an installed notification-capable build. Inspect actual OS alerts, including expanded text and history, with previews enabled on a test phone. A lock-screen mockup cannot pass these cases.

| ID / persona | Preconditions and input | User actions | Expected UI | Expected OS or API state |
|---|---|---|---|---|
| FT01 B | Z, permission undecided, sound enabled on test phone | 1 Read method. 2 Choose silent reminders, allow and start. 3 Lock for 25 min. 4 Expand alert and open it. | One silent generic break alert. No PRIVATE-73, course, venue, identity or task text. Opens correct break prompt. | One delivered alert, no sound or vibration for silent setting. Inspect payload for private fields. No activity mutation. |
| FT02 B | Fresh denial, then already denied | 1 Decline alerts. 2 Use in-app reminders. 3 Finish round with app open. 4 Repeat via Start in app only. | Timer still works. Visible break prompt, no permission loop or false lock-screen promise. | Zero scheduled system alerts. In-app-only skips OS prompt. |
| FT03 B | Active 25-min round | 1 Pause with 12 min left. 2 Background past old deadline. 3 Resume. 4 Stop before new deadline. | Paused time remains 12 min. No stale or double alert. Stop ends session. | Original alert cancelled. One replacement due 12 min after resume, then none. |
| FT04 B | Four full rounds, Z duration changed to 100 with window 13:00–16:00 | 1 Complete rounds 1–3. 2 Start a short break, skip another. 3 Finish round 4. 4 Wait through long rest. | 25-min focus, 5-min short breaks, 15-min fourth break. No automatic next round. Reader announces transitions without per-second chatter. | Exactly one transition per boundary. Four rounds counted. No duplicate alerts or automatic task completion. |
| FT05 B | First start has passed | 1 Open old plan. 2 Try starting. 3 Request new preview or return to Today. | Explain stale schedule. No timer starts until fresh choice. | No stale reminder. New preview uses server time. Adoption conflicts follow DP19. |
