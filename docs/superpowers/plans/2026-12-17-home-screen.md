# Home screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the Figma "01 · Home" dashboard as the screen UniEnable opens on, with a Home | Plan | Communicate bar.

**Architecture:** Keep the app's own `useState` navigation in `App.tsx` (no navigation library). Home is one
screen built from small parts (logo, tile, up-next card). Plan and Communicate are the existing
`TodayFlow` and `TalkFlow`, which gain an optional starting screen and an `onExit` for Home's shortcuts.

**Tech Stack:** React Native 0.88 / Expo 58, TypeScript, `phosphor-react-native` (duotone, per-icon imports), `react-native-svg`, Jest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-17-home-screen-design.md` (approved 17 Dec 2026 with refinements: hide venue + separator when absent; the reference fixture, venue included, for isolated visual testing; Inter only if already available (it isn't); DEF-001 stays separate).

## Global Constraints

- Figma values are law at 390 × 844, default text; tolerance ±2 dp, colours exact (spec table).
- Colours: background `#F6F9FF`, tile + selected tab `#E4EEFF` (new token `C.tile`), blue `#194BBD`, ink `#10233F`, muted `#475970`, paper `#FFFFFF`.
- Fonts: `F.bold` everywhere except the card's time line (`F.regular`, 19).
- Every control: `accessibilityRole`, `accessibilityLabel`, `minHeight ≥ 48`, never a fixed height; font scaling on.
- Only `api.ts` calls `fetch`; Home reads tasks through `useServices().activities.list`.
- Don't touch `API.md`, `src/deviceId.ts`, `src/scheduler.ts`, `docs/REAL_USER_E2E.md`.
- No new dependencies. No commits (the owner asked for none): the "commit" step of each task is replaced by a `git diff --stat` check.
- Copy: heading "What do you need to do?"; tiles "Navigate", "Find facilities", "Plan", "Communicate"; button "Voice conversation"; card "Up next today" / "Details"; tabs "Home", "Plan", "Communicate"; Audio help "Audio help".

## Review Focus

1. **Tasks that can't load (DEF-001, offline, 500):** Home still renders every tile and tab, the card shows plain words + Try again. → Task 3 test `HOME-12`.
2. **A finished or past item:** a done task, or one whose end has passed, is never "up next". → Task 2 tests.
3. **A flexible task with only one planned time, or none:** never shown (no real time). → Task 2 test.
4. **Largest text:** nothing with a fixed height; the Home body scrolls. → Task 3 test `HOME-23`.
5. **Pressing Details after the task was deleted elsewhere:** the existing details screen already handles a gone task ("gone" state); Home passes the task as last loaded. → Task 4 test `HOME-10` asserts the details screen opens; deletion handling stays the details screen's.

---

### Task 1: Theme token, logo and Home tile

**Files:**
- Modify: `apps/mobile/src/theme.ts` (add `tile: '#E4EEFF'` to `C`)
- Create: `apps/mobile/src/components/Logo.tsx`, `apps/mobile/src/components/HomeTile.tsx`
- Test: `apps/mobile/tests/components/HomeTile.test.tsx`

**Interfaces:**
- Produces: `Logo({ size = 42 }: { size?: number }): JSX.Element` (the `logo.svg` mark, `accessible={false}`).
- Produces: `HomeTile({ label, Icon, onPress }: { label: string; Icon: React.ComponentType<IconProps>; onPress: () => void }): JSX.Element`: one `Pressable`, role `button`, label = `label`, fill `C.tile`, radius 22, `minHeight: 150`, icon 47 duotone `C.primary` hidden from readers, text `F.bold` 21 `C.ink` centred.

- [ ] **Step 1: Write the failing test** `T-HTILE-01 a tile is one button named by its word, at least 48 tall, and calls onPress once`: render with `label="Navigate"`; `getByRole('button', { name: 'Navigate' })`; style `minHeight >= 48` and no `height`; press → `onPress` called 1 time. `T-HTILE-02 long labels wrap (no numberOfLines)`.
- [ ] **Step 2: Run** `npx jest tests/components/HomeTile.test.tsx` → FAIL (module not found).
- [ ] **Step 3: Implement** `Logo` and `HomeTile` as above.
- [ ] **Step 4: Run** the same command → PASS. `npm run typecheck` → exit 0.

### Task 2: "Up next" choice and card

**Files:**
- Create: `apps/mobile/src/upNext.ts`, `apps/mobile/src/components/UpNextCard.tsx`
- Test: `apps/mobile/tests/logic/upNext.test.ts`, `apps/mobile/tests/components/UpNextCard.test.tsx`

**Interfaces:**
- Produces: `nextActivity(items: readonly Activity[], now: string /* HH:mm */): { task: Activity; start: string; end: string } | null`.
  Candidates: `!completed` and (fixed: no `durationMin` → `startTime/endTime`) or (both `plannedStart` and `plannedEnd` → those). Keep those with `end > now`; earliest `start` wins; ties → earlier `end`, then name.
- Produces: `UpNextCard(props: { state: 'loading' } | { state: 'error'; message: string; onRetry: () => void } | { state: 'empty' } | { state: 'ready'; title: string; start: string; end: string; venue?: string; onDetails: () => void }): JSX.Element`.
  Ready: eyebrow "Up next today" (Bold 18 blue), Details button (99×48 min, radius 12, label `Details, ${title}`), title Bold 26 ink, line `${start} – ${end}` plus `   ·   ${venue}` only when `venue` is non-empty. Loading: "Checking what's next…" with `accessibilityState.busy`. Empty: "Nothing else with a set time today." Error: `message` + "Try again" button.

- [ ] **Step 1: Failing logic tests** `T-NEXT-01 fixed event later today is next` (fixedEvent 10:00–11:00 at now 07:30 → start '10:00'); `T-NEXT-02 done tasks and past ends are skipped` (end '07:30' at now '07:30' is skipped: strict `end > now`); `T-NEXT-03 flexible with no or half a plan is skipped`; `T-NEXT-04 planned flexible uses plannedStart/End`; `T-NEXT-05 earliest start wins; empty list → null`.
- [ ] **Step 2: Failing card tests** `T-UPN-01 ready shows title, "10:00 – 11:00 · COM1-0208" with venue`; `T-UPN-02 no venue: no separator, text is exactly "10:00 – 11:00"`; `T-UPN-03 Details is a button named "Details, CS2113 Tutorial", ≥48, calls onDetails`; `T-UPN-04 loading is busy`; `T-UPN-05 empty text, no Details`; `T-UPN-06 error shows the message and Try again calls onRetry`.
- [ ] **Step 3: Run** `npx jest tests/logic/upNext.test.ts tests/components/UpNextCard.test.tsx` → FAIL (modules missing).
- [ ] **Step 4: Implement** both files.
- [ ] **Step 5: Run** → PASS; typecheck exit 0.

### Task 3: HomeScreen and UnavailableScreen

**Files:**
- Create: `apps/mobile/src/screens/HomeScreen.tsx`, `apps/mobile/src/screens/UnavailableScreen.tsx`
- Test: `apps/mobile/tests/screens/HomeScreen.test.tsx`

**Interfaces:**
- Consumes: Task 1 `Logo`, `HomeTile`; Task 2 `nextActivity`, `UpNextCard`; `useServices().activities.list({ from, to })`; `toIsoDate` from `src/dates.ts`; `errorMessage`-style plain words: reuse whatever TodayScreen uses for load errors (`src/changeErrors.ts`/`apiErrors.ts`).
- Produces: `HomeScreen(props: { onNavigate: () => void; onFindFacilities: () => void; onAudioHelp: () => void; onPlan: () => void; onCommunicate: () => void; onVoice: () => void; onDetails: (task: Activity) => void; now?: Date; venueOf?: (task: Activity) => string | undefined }): JSX.Element`. One GET for today on mount and on Try again; ignores an answer after unmount.
- Produces: `UnavailableScreen({ feature, onBack }: { feature: string; onBack: () => void }): JSX.Element`: title = `feature` (`accessibilityRole="header"`), text "This isn't available yet. It's coming in a later version of UniEnable.", Back button (label "Back"); the text is announced on open (`AccessibilityInfo.announceForAccessibility`).

- [ ] **Step 1: Failing tests** (fake services, `now = new Date(2027,0,27,7,30)`): `HOME-02` logo hidden + text "UniEnable"; `HOME-03` button "Audio help" calls onAudioHelp; `HOME-04` header text "What do you need to do?"; `HOME-05` four buttons Navigate, Find facilities, Plan, Communicate in that order, each calls its prop; `HOME-08` "Voice conversation" calls onVoice; `HOME-09` fixture `{name:'CS2113 Tutorial', date:'2027-01-27', startTime:'10:00', endTime:'11:00'}` with `venueOf` → 'COM1-0208' shows title and "10:00 – 11:00   ·   COM1-0208"; `HOME-10` Details calls onDetails with that task; `HOME-11` empty list → empty text; `HOME-12` list rejects → message + Try again, and all six other buttons still present and pressable; `HOME-19` every button has a non-empty label and no style `height`; `HOME-21/22` UnavailableScreen("Navigate") shows header + Back calls onBack; `HOME-23` the Home body is a `ScrollView`.
- [ ] **Step 2: Run** `npx jest tests/screens/HomeScreen.test.tsx` → FAIL.
- [ ] **Step 3: Implement.** Layout: `ScrollView` padding 20; header row (logo 42 + wordmark Bold 23 blue, gap 8 / Audio help pill white radius 24 min 48 × 134); heading Bold 28 margin-top ~18; grid = two rows of `flexDirection:'row', gap:12`, each tile `flex:1`; Voice button marginTop 23, min 60, radius 20, mic duotone 28 white, gap 10; card marginTop 32.
- [ ] **Step 4: Run** → PASS; typecheck exit 0.

### Task 4: Tabs, app frame, shortcuts and Android Back

**Files:**
- Modify: `apps/mobile/src/components/TabBar.tsx` (tabs `home`/`plan`/`communicate`, icons House/CalendarBlank/ChatsCircle, duotone, `fill` when selected, selected bg `C.tile`)
- Modify: `apps/mobile/src/auth/screenAccess.ts` (`ScreenId` uses `home | plan | communicate`, all public)
- Modify: `apps/mobile/src/screens/TodayFlow.tsx` (props `initialTask?: Activity; onExit?: () => void`: start on details of `initialTask`; its Back calls `onExit` when given, else the list)
- Modify: `apps/mobile/src/screens/TalkFlow.tsx`, `apps/mobile/src/screens/ChatScreen.tsx` (TalkFlow `initialView?: 'chat'; onExit?: () => void`; ChatScreen `note?: string` shown above messages)
- Modify: `apps/mobile/App.tsx` (start `'home'`; header hidden on Home; overlays add `{ name: 'unavailable', feature }`; shortcuts; `BackHandler`; `AppProps.venueOf?` passed to Home)
- Test: `apps/mobile/tests/screens/AppHome.test.tsx`

**Interfaces:**
- Consumes: Task 3 `HomeScreen`, `UnavailableScreen`.
- Produces: `TabId = 'home' | 'plan' | 'communicate'`; `decideBack(state: { overlay: boolean; tab: TabId; shortcut: boolean }): 'close-overlay' | 'home' | 'exit'` exported from `App.tsx` for testing (overlay → close; shortcut or tab ≠ home → home; else exit).
- Voice note copy: "Listening isn't available yet. Type, or use Speak on a phrase."

- [ ] **Step 1: Failing tests:** `HOME-01/13` fresh App → Home heading shown, tab "Home" selected; `HOME-06` Plan tile → "Today's Plan" heading and tab Plan selected; `HOME-07` Communicate tile → Talk grid; `HOME-08` Voice → chat with the note; its Back → Home; `HOME-10` Details → task details; its Back → Home; `HOME-14/15` press each tab, then Home again; `HOME-16` guest sees Home with no sign-in; `HOME-17` signed-in fake auth sees Home; `HOME-18` Plan → "Account" button → Account screen; `HOME-24` `decideBack` table (4 rows) and a hardware back event on Plan returns to Home (mock `BackHandler`).
- [ ] **Step 2: Run** `npx jest tests/screens/AppHome.test.tsx` → FAIL.
- [ ] **Step 3: Implement** the modifications above.
- [ ] **Step 4: Run** → PASS; typecheck exit 0.

### Task 5: Bring older tests up to the new start (no weaker asserts)

**Files:** `tests/components/TabBar.test.tsx`, `tests/screens/App.test.tsx`, `tests/screens/AppAuth.test.tsx`, `tests/integration/journeys.test.tsx`, `tests/integration/a11yAudit.test.tsx`, plus any others `npm test` shows failing for this reason only.

- [ ] **Step 1: Run** `npm test` and list every failure. Each must be caused by "opens on Home" or tab names; any other failure → stop and use systematic-debugging.
- [ ] **Step 2: Update** each: press the Plan/Communicate tab (or tile) where they pressed Today/Talk; T-TAB-01 becomes "three tabs, Home, Plan, Communicate"; T-APP-01 "opens on Home"; the a11y audit adds Home and UnavailableScreen. Keep every original assertion's intent.
- [ ] **Step 3: Run** `npm test` → 0 failed; `npm run lint` → exit 0.

### Task 6: Visual reference fixture, docs, emulator comparison

**Files:**
- Create: `apps/mobile/visual/homeReference.tsx` (renders `AppRoot` with `createFakeServices({ activities: createFakeActivityService([CS2113 Tutorial fixture]) })` and `venueOf` → 'COM1-0208'; also `?state=empty|error` variants via `EXPO_PUBLIC_VISUAL_FIXTURE=home|home-empty|home-error`)
- Modify: `apps/mobile/index.ts` (register the fixture root only when `process.env.EXPO_PUBLIC_VISUAL_FIXTURE` is set; otherwise unchanged)
- Modify: `startingkit/WORKFLOW.md:44,318`, `docs/DEVELOPMENT_PROGRESS.md` (post-M14 entry)

- [ ] **Step 1:** Start Metro with `EXPO_PUBLIC_VISUAL_FIXTURE=home`, cold-start on the emulator, screenshot + layout dump.
- [ ] **Step 2:** Compare boxes (dp) with the spec table and colours by pixel sampling; side-by-side image with `home.png`; heat-map diff. Fix, repeat (≥ 3 rounds if big gaps remain).
- [ ] **Step 3:** Real app (no fixture, private API): screenshots 1–8 from the spec's Visual check list, including `font_scale 2.0`.
- [ ] **Step 4:** Docs edits; `git diff --stat` shows only planned files.
