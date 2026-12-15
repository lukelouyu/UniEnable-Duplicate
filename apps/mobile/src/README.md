# What goes where in `src/`

```
src/
  api.ts               ← the ONLY place that talks to the API (TEAMMATE_GUIDE section 7)
  types.ts             ← the shapes of the data from the API (Activity = a task, Phrase)
  theme.ts             ← the Figma colours, font and styles: C, F, SIZE, S
  components/          ← small blocks used on many screens
    UI.tsx             ← ready-made: PrimaryButton, Chip, InfoBanner, SectionTitle, InlineError
    TabBar.tsx         ← STARTER: M1 section 6
    TaskCard.tsx       ← STARTER: M1 section 7
  screens/             ← one file per screen
    TodayScreen.tsx    ← STARTER: M1 section 8
    TalkScreen.tsx     ← STARTER: M1 section 9.1 (or TEAMMATE_GUIDE 4.11), the real screen in M2
  scheduler.ts         ← the "Plan my day" algorithm. Luke owns it: talk to him first
  scheduler.test.ts    ← its tests: npm run test:plan (PLANNER_ALGORITHM section 6)
  quickAdd.ts          ← Exercise 1: words → ratings (PLANNER_ALGORITHM section 7)
  quickAdd.test.ts     ← Exercise 1's tests (switched off until you start)
  Planner.tsx          ← Luke's first "Plan my day" prototype (not shown in the app yet)
  FocusTimer.tsx       ← Luke's focus timer prototype (after the MVP)
../scripts/try-plan.ts ← a practice day for the planner: npm run try:plan
../assets/             ← the app icon and the browser-tab icon
```

**STARTER** files only hold a placeholder, so the folders are ready and the app still builds. Replace what's inside when the guide tells you to. All guides are in `startingkit/` at the top of the repo.

**A new screen?** Put it in `screens/` as `SomethingScreen.tsx`. Put a block that two screens share in `components/`.
