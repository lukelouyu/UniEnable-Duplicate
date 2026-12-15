# Rules for AI helpers (Claude Code, Codex)

This is **UniEnabler 2.0**: a React Native (Expo) app in `apps/mobile` and a Node.js API in `apps/api`. The people working here are learning, so keep changes **small** and **explain them**.

## Before you change anything
1. Read `README.md`, `startingkit/WORKFLOW.md` and `apps/api/README.md`.
2. Read the files you will change, and say which files you plan to change.
3. After changing code, run `npm run typecheck` and `npm test`.

## Rules
- **One feature per change.** Don't change files that the task doesn't need.
- **Saved data goes to the API, never the phone.** No `AsyncStorage`, files or a phone database for the student's data. Screens call functions in `apps/mobile/src/api.ts`; only `api.ts` calls `fetch`.
- **Don't change `apps/api/`** or `apps/mobile/src/scheduler.ts` unless Luke asked for it. Luke owns the API and the planner.
- **Accessibility:** every button has `accessibilityRole` and `accessibilityLabel` and is at least 48 tall; text works at the largest size; errors are shown in plain words.
- **Use the glossary words on screen** (`startingkit/WORKFLOW.md` section 9): "Plan my day", "Effort", "Busy-ness", "Me / Them".
- **Follow the Figma design** in `startingkit/design/`. Use colours and styles from `apps/mobile/src/theme.ts`.
- **Fake data only.** No real names, phone numbers, student data or secrets in Git. The API has no login: never put it on the public internet.
- Priority of a task = `urgency² × (importance + commitment)`, ratings 1–5. If any rating is missing, the API returns `null`.
