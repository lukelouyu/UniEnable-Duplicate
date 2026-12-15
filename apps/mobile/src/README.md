# What goes where in `src/`

A map for finding your way. The guides tell you which file to open for each step.

```
src/
  api.ts               ← the ONLY place that talks to the API (TEAMMATE_GUIDE section 7)
  theme.ts             ← colours, fonts, sizes. M1 replaces it with the Figma theme
  types.ts             ← the shapes of the data (Task, Phrase, …)
  scheduler.ts         ← the "Plan my day" algorithm. Luke owns it: talk to him first
  scheduler.test.ts    ← its safety net: npm run test:plan (PLANNER_ALGORITHM section 6)
  quickAdd.ts          ← Exercise 1, words → ratings (PLANNER_ALGORITHM section 7)
  quickAdd.test.ts     ← Exercise 1's tests (switched off until you start)
  components/          ← small blocks used on many screens
    UI.tsx             ← existing buttons and cards
    TabBar.tsx         ← STARTER: M1 section 6
    TaskCard.tsx       ← STARTER: M1 section 7
  screens/             ← one file per screen
    TodayScreen.tsx    ← STARTER: M1 section 8
    TalkScreen.tsx     ← STARTER: M1 section 9.1, the real screen in M2
    HomeScreen.tsx, MapScreen.tsx, PlanScreen.tsx, CommunicateScreen.tsx, SensorsScreen.tsx
                       ← old screens. Keep them: we reuse parts later
../scripts/try-plan.ts ← a practice day for the planner: npm run try:plan
```

**STARTER** files only hold a placeholder, so the folders are ready and the app still builds. Replace their contents when the guide tells you to.

**New screen later?** Put it in `screens/` as `SomethingScreen.tsx`. Put a block that two screens share in `components/`.
