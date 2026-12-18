UniEnable v0.1.0 is the first release of the student assistance app for NUS students with disabilities. It is built with Expo (React Native) and runs against the UniEnabler Django API.

## What works in v0.1.0

### Home
- The app opens on **Home**, with four large tiles: Navigate, Find facilities, Plan and Communicate.
- **Voice conversation** opens the typed chat.
- An **"Up next today"** card shows your next task with a set time.
- A bottom bar with **four icon tabs** in a round pill: Home, Plan, Communicate and Account. Screen readers say each tab's name, and the open tab is shown by a filled icon, not by colour alone.

### Communicate (Talk)
- **Nine phrase cards** in three groups: Help, Talking and Breaks. Tap a card to show it in big text or have the phone **speak** it.
- **My phrase:** make your own card.
- **Chat:** a typed Me / Them conversation with the person in front of you. The Send button stays above the keyboard.

### Plan (Today's Plan)
- See your tasks for **Today, Tomorrow or 7 days**, with **"Do next"** first.
- **Quick add** (the round **+**): only a name is needed. You can choose When (Today, Tomorrow, This week or Later) and Importance (Must do, Should do or Nice to do).
- Open a task to see its details, **mark it done**, or **delete it with Undo**.
- **Plan my day** suggests an order and a time for each task, with a reason, and keeps tasks with a set time where they are.
- Tasks are saved on the server, separately for each phone. A save that is sent twice because of a network problem no longer creates a duplicate (DEF-004; needs the backend fix below).

### Account
- An **Account** tab with sign in and create an account. **Sign-in is a mock in this release** (see Known limitations).

### Accessibility
- Built for screen readers: every button and tab has a spoken name and a touch area of at least 48 × 48.
- Large text: the app grows with the phone's text size and was checked at 1.0× and 2.0×. Tile words, tab icons and the round + stay readable and don't get cut off.
- Theme colours throughout, and no meaning is shown by colour alone.

### Fixes in this release
- **DEF-001:** identify the phone correctly on Expo Go Android.
- **DEF-002:** form fields and their buttons stay visible while typing.
- **DEF-003:** dates and times use Singapore (campus) time.
- **DEF-004:** adding a task is safe to resend (`Idempotency-Key`). It needs the backend change in lukelouyu/unienabler-backend#1, which must be deployed with `migrate`.
- **OBS-03:** Chat's Send button stays above the keyboard.

## Known limitations
- **Not verified on real devices.** All testing was on an Android 15 emulator in Expo Go and in automated tests: Jest 580/580, private acceptance suite 29/29, backend 360 tests. Against the release criteria (`docs/RELEASE_CRITERIA.md`), the 61 real-user checks are 0 PASS, 0 FAIL, 61 BLOCKED. The QA recommendation is **INSUFFICIENT EVIDENCE**: it still needs a physical Android phone with TalkBack, and an iPhone with VoiceOver.
- **Sign-in is a mock.** Accounts are not stored on a server (`docs/AUTH_DECISION.md`).
- **Navigate, Find facilities and Audio help** show a "not available yet" screen.
- **Voice conversation** opens the typed chat. There is no speech-to-text yet.
- No reminders or notifications.

## Future improvements
1. **Real-device testing:** run the release checklist on a physical Android phone with TalkBack and on an iPhone with VoiceOver, at default and maximum text, then update the verdicts.
2. **Fixed classes and set-time events:** add a task with a set day and time (Figma 11–12) and make sure Plan my day never plans over a class.
3. **Repeating classes (series):** weekly classes, with editing or deleting one session or all of them (Figma 13–15).
4. **NUSMods import:** paste a NUSMods share link to import classes and exams, review them before saving, and re-import when your timetable changes (Figma 16–20).
5. **Real sign-in:** a server-backed account in place of the mock, so tasks can follow a student across phones.
6. **Campus access:** Navigate (step-free routes) and Find facilities (accessible toilets, lifts, entrances).
7. **Voice:** speech-to-text in Voice conversation, and Audio help.
8. **Reminders and notifications** for planned tasks.
9. **Focus and rest:** the focus timer and break prompts from the design.

**Full changelog:** the commits on `main` up to this tag.
