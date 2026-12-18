# Rules for AI helpers (Claude Code, Codex)

This is **UniEnabler 2.0**: a React Native (Expo) app in `apps/mobile`. The API is Luke's Django server in a separate repo, online at https://unienabler-api.onrender.com (endpoints: `API.md`). The people working here are learning, so keep changes **small** and **explain them**.

## Before you change anything
1. Read `README.md`, `startingkit/WORKFLOW.md` and `API.md`.
2. Read the files you will change, and say which files you plan to change.
3. After changing code, run `npm run typecheck` and `npm test`.

## Rules
- **One feature per change.** Don't change files that the task doesn't need.
- **Saved data goes to the API, never the phone.** No `AsyncStorage`, files or a phone database for the student's data. Screens call functions in `apps/mobile/src/api.ts`; only `api.ts` calls `fetch`.
  - Two exceptions, neither is the student's data: the random **device ID** in `apps/mobile/src/deviceId.ts`, which tells the API which phone is asking, and the **refresh token** (Track A), kept only in `expo-secure-store` through `apps/mobile/src/auth/tokenStorage.ts`. The access token lives in memory only (`auth/session.ts`). Don't store anything else on the phone.
- **Don't change `API.md`, `apps/mobile/src/deviceId.ts`** or `apps/mobile/src/scheduler.ts` unless Luke asked for it. Luke owns the API and the planner.
- **Accessibility:** every button has `accessibilityRole` and `accessibilityLabel` and is at least 48 tall; text works at the largest size; errors are shown in plain words.
- **Use the glossary words on screen** (`startingkit/WORKFLOW.md` section 9): "Plan my day", "Effort", "Busy-ness", "Me / Them".
- **Follow the Figma design** in `startingkit/design/`. Use colours and styles from `apps/mobile/src/theme.ts`.
- **Fake data only.** No real names, phone numbers, student data or secrets in Git. Tokens never go in logs, screens, URLs or AuthState.
- **Accounts (Track A).** The API has sign-in under `/api/auth` (see `API.md`). Guest stays the default and no screen may require an account. `api.ts` adds `Authorization: Bearer` to task and plan requests when signed in, and after a 401 refreshes once and retries.
- Priority of a task = `urgency² × (importance + commitment)`, ratings 1–5. If any rating is missing, the API returns `null`.

## Dev build and feature flags (v0.2.0)
- The app runs in an **EAS development build** (`apps/mobile/eas.json`, profile `development`), not Expo Go, because v0.2.0 adds native modules. See `README.md` "Dev build".
- Every v0.2.0 track is behind one flag in `apps/mobile/src/featureFlags.ts`, all off by default. With a flag off the app must behave exactly like v0.1.0. Screens call `isEnabled(...)`; never read `EXPO_PUBLIC_FLAG_*` env vars anywhere else.
