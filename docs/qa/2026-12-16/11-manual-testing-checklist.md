# 11 · Manual testing checklist (for people with phones)

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

Use the private Django only (`EXPO_PUBLIC_API_URL` set to it; check its request log shows your requests). Synthetic data only. Record for each run: phone model, OS, build, text size, reader on/off, permissions, clock. Mark each line PASS / FAIL / BLOCKED / NOT RUN with a screenshot or focus transcript.

## Before you start
- [ ] Phone clock: Wed 27 Jan 2027 07:30, Singapore time. Server clock frozen to the same.
- [ ] Fresh install or cleared app data. Seeds loaded per the spec's persona.
- [ ] DEF-001 fixed (otherwise Plan shows "This phone could not be identified").

## Shared (every screen) · Android TalkBack and iPhone VoiceOver, default and max text
- [ ] UI01 Open the keyboard on Quick add, My phrase and Chat: field and Save/Send stay visible; tab bar never covers them (DEF-002).
- [ ] UI01 Max text on Plan, Talk, Account, Chat: nothing clipped or off-screen; everything scrolls.
- [ ] UI02 Swipe forward/back through each screen: Back/title → content → actions → tabs. Each control says its name and role once. Selected and disabled states spoken.
- [ ] UI02 Open Clear conversation and Delete activity confirmations: focus stays inside, returns to the trigger on cancel.
- [ ] UI03 Reader gestures never trigger an app action; every action has a tap equivalent. Watch for OBS-01 (screen changing on scroll).

## Talk (persona C, mic denied)
- [ ] TK01 I need help → Flip: partner can read "I need assistance."; reader still reaches Flip back.
- [ ] TK02 My phrase: spaces, 201, then 200 characters; saved phrase still there after switching tabs; gone after closing the app.
- [ ] TK03 Speak plays once (listen); Stop and Back silence it; with speech turned off in system settings the text stays readable and flippable.
- [ ] TK04 Me "Which room?", hand phone over, Them "Room 210.": each bubble announces its speaker; blank Send disabled; Send reachable with keyboard up.
- [ ] TK08 Clear conversation → Keep it, then Yes, clear it.
- [ ] TK09 Airplane mode → Talk shows the load error; chat still works; reconnect → Try again brings nine cards back once.

## Account (personas A–C)
- [ ] AC01 Guest offline start: both tabs usable; after reconnect Plan shows an honest empty list.
- [ ] AC02 Sign in with blank, `qa-c@`, `a b@example.test`, `a@@b.test`: error on submit, spoken once, input kept.
- [ ] AC03 Register with 7 then 8 characters; same email in capitals with spaces → asked to sign in.
- [ ] AC04 Wrong password and unknown email give the same message; relaunch returns to guest.

## Planning (persona A/B, after DEF-001 fix)
- [ ] DP01 Today / Tomorrow / 7 days show the seeded tasks in the right places.
- [ ] DP02 Add "Read chapter 3" (try blank and 121 characters first); Mark done, then reopen.
- [ ] DP08 Delete → Cancel; Delete → Undo at about 5 s while on Plan.
- [ ] DP09 Delete X, then leave the tab; X is gone after refresh.
- [ ] DP13/DP18 Plan my day → Use this plan twice quickly; relaunch shows the planned times.
- [ ] DP22 Plan my day with nothing flexible: no adopt button.

## Student sessions (consent required; not done by the AI agent)
- [ ] Recruit students who use the relevant access methods; give only the goal; observe independent completion, retries, help and stopping points; then replay the checks with synthetic data.

## Update · 17 Dec (latest): what is still manual

- DEF-001 is fixed, so the "DEF-001 fixed" precondition is met.
- **DP11 / DP20:** rerun with the proxy after DEF-004 is fixed. Expect one POST and no silent resend.
- **UI01 / TK04:** with the keyboard open, note whether you had to scroll to reach Send (OBS-03).
- **DP08:** time Undo at about 4.9, 5.0 and 5.1 s with a stopwatch, or a scripted clock.
- **AC01:** real airplane mode on an installed build (not Expo Go).
- Everything else above still stands. Phase C covered only the Android reader-off parts.
