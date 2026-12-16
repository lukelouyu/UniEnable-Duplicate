# What goes where in `src/`

```
src/
  api.ts               ← the ONLY place that talks to the API (TEAMMATE_GUIDE section 7)
  apiConfig.ts         ← checks the API link (EXPO_PUBLIC_API_URL). Used by api.ts only
  apiErrors.ts         ← the errors api.ts throws, each with a `kind` (e.g. 'network', 'not-found')
  apiValidation.ts     ← checks every API answer really has the shape in types.ts
  types.ts             ← the shapes of the data from the API (Activity = a task, Phrase)
  services/            ← what screens may ask for, without knowing how it's done
    contracts.ts       ← the service interfaces (tasks, phrases, speech, chat, notifications, planning)
    ServiceContext.tsx ← <ServiceProvider> and useServices(): how screens get services
    deviceIdentity.ts  ← the device ID, done safely (not used by the app until M6)
  theme.ts             ← the Figma colours, font and styles: C, F, SIZE, S
  components/          ← small blocks used on many screens
    UI.tsx             ← ready-made: PrimaryButton, Chip, InfoBanner, SectionTitle, InlineError
    TabBar.tsx         ← the bottom tabs, Today and Talk (built in M1a)
    TaskCard.tsx       ← STARTER: M1 section 7
  screens/             ← one file per screen
    TodayScreen.tsx    ← placeholder (M1a); the real Today screen comes in M1b (M1 section 8)
    TalkScreen.tsx     ← placeholder (M1a); the real screen comes in M2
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

**Tests for the app** go in `apps/mobile/tests/` (run with `npm test`). They use fake services from `tests/mocks/` and never reach the real API.
