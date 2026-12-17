# Home screen: design

Date: 17 Dec 2026 · Status: for approval · Not committed (no commits were asked for)

## Intent

Give UniEnable a Home dashboard as the screen the app opens on, built exactly to the Figma frame
**"01 · Home"** (`UniEnable-Design-v12.fig`, also exported as `startingkit/design/screens/later/home.png`).
The student lands on one calm screen that says what they can do, with big targets, and reaches the
planner and Talk from it. The phrase-tile variant (`Home-Blue-2.png`, "1 of 2 / Next", "Settings",
"View details") is **out**.

This reverses the recorded decision "the MVP opens straight on Today" (`startingkit/WORKFLOW.md:44`
and `:318`). The reversal was asked for directly by the project owner in the request of 17 Dec 2026
("make it the default landing screen"). Those two lines are updated in the same change, so docs and
app agree. It sits outside the M0–M14 milestones: record it in `docs/DEVELOPMENT_PROGRESS.md` as a
post-M14 addition.

## Goals

- Home is the default screen on every launch, for guests and signed-in students.
- Bottom bar: **Home | Plan | Communicate** (was Today | Talk). Plan = the existing Today flow,
  Communicate = the existing Talk flow, both unchanged inside.
- Every Home control does something honest. Nothing is silent.
- Accessibility rules in AGENTS.md hold: role, label, ≥ 48 tall, works at largest text, plain errors.

## Non-goals

- Building Navigate, Find facilities, Audio help or listening (all post-MVP in WORKFLOW.md §8).
- Fixing DEF-001 (phones can't make a device ID). Home must stay usable while it exists.
- Changing `REAL_USER_E2E.md`, `API.md`, `deviceId.ts`, `scheduler.ts`.

## Anti-goals (failure even if it "works")

- A button that looks like it works but does nothing, or pretends a missing feature exists.
- The sample "CS2113 Tutorial" shown as if it were the student's real data.
- Home blank or stuck when the task list fails to load.
- Turning off font scaling to match the picture.

## Exact visual spec (from the Figma file, 390 × 844 frame)

| Part | Figma values | App |
|---|---|---|
| Screen | fill `#F6F9FF` | `C.background` (same) |
| Logo | "Open arms" mark 42×42 at (18,15) | `startingkit/design/logo/logo.svg` (same mark) drawn with `react-native-svg` |
| Wordmark | "UniEnable", Atkinson Bold 23, `#194BBD`, x = 68 | `F.bold`, `C.primary` |
| Audio help | pill 134×48, white, radius 24, text Bold 19 `#194BBD` | white pill, `minHeight 48` |
| Heading | "What do you need to do?", Bold 28, `#10233F`, y = 78 | `C.ink` |
| Tiles | 2×2, each 169×150, radius 22, fill `#E4EEFF`, gutter 12, page padding 20 | fill `#E4EEFF` (new token `C.tile`; theme's `primaryLight` is `#E1EBFF`, close but not the Figma value) |
| Tile icon | Phosphor duotone 47×47, `#194BBD`; compass, map-pin, calendar-blank, chats-circle | `weight="duotone"` |
| Tile label | Bold 21, `#10233F`, centred, 20 below icon | |
| Voice conversation | 350×60 at y = 469, fill `#194BBD`, radius 20, mic duotone 28 white + Bold 21 white, gap 10 | |
| Up next card | 350×162 at y = 561, white, radius 20, padding 18 | `C.paper` |
| Card eyebrow | "Up next today", Bold 18 `#194BBD` | |
| Card Details | button 99×48, radius 12, Bold 19 `#194BBD`, top-right | |
| Card title | Bold 26 `#10233F` | |
| Card time line | Inter Regular 19 `#475970` | `F.regular` (Atkinson) 19, `C.muted`: Inter isn't loaded; adding a font for one line isn't worth it |
| Bottom bar | 390×98 white; tabs 102 / 98 / 150 wide × 72, radius 18; selected fill `#E4EEFF`; icons duotone 28 `#194BBD`; label Bold 18, selected `#194BBD`, others `#10233F` | tabs sized by content, as Figma |

Large text: the screen scrolls vertically. Tiles keep two columns but grow in height; labels wrap.
Nothing has a fixed height except minimums.

## Behaviour

**App frame (`App.tsx`)**: tab state `'home' | 'plan' | 'communicate'`, starting `'home'`.
- The Guest / Account header shows on Plan and Communicate (as now) and **not** on Home. Account is
  reached from those two tabs. Sign-in restore never changes the tab.
- Overlay screens (Account, Sign in, Create account, and the new "Not available yet") work as today.

**Home controls**

| Control | Goes to |
|---|---|
| Plan tile, Plan tab | Today flow (unchanged) |
| Communicate tile, Communicate tab | Talk flow (unchanged) |
| Voice conversation | Talk flow, opened on the existing **Me / Them chat**, with a short note at the top: "Listening isn't available yet. Type, or use Speak on a phrase." *(My call: you didn't choose; it's a real working chat and the note is honest. Easy to switch to "Not available yet".)* |
| Navigate, Find facilities, Audio help | A "Not available yet" screen: the feature's name as title, one plain sentence that it's coming later, and Back (returns to Home). Announced on open. |
| Details on the card | Today flow opened on that task's existing details screen |

**Where Back goes after a shortcut** *(my call: return to where the student came from)*: Details
opened from Home → its Back returns to **Home**; the Plan tab still opens on its list afterwards.
Chat opened by Voice conversation → its Back returns to **Home**. Opened from inside Plan or
Communicate, they behave as today. So TodayFlow and TalkFlow each get an optional starting screen
**and** an optional `onExit` used only for that shortcut.

`src/auth/screenAccess.ts` also uses the tab ids `'today'`/`'talk'`; rename them with the tabs.

**Up next today card** (reads `activities.list({ from: today, to: today })` through the existing
services, so `api.ts` is still the only caller of `fetch`):
- Candidates: today's tasks that are not done and have real times: a fixed event's `startTime/endTime`,
  or a planned task's `plannedStart/plannedEnd`. Flexible tasks with no plan are left out (they
  have a window, not a time).
- Shows the one with the earliest start among those whose end is after now (phone time). Title =
  task name; line 2 = `10:00 – 11:00`. **No venue**: the API has no venue field, so the reference's
  "· COM1-0208" isn't shown. (Seeds keep the venue inside the name, e.g. "CS2113 T5 COM1-0210".)
- Loading: "Checking what's next…" (busy). Empty: "Nothing else with a set time today." (no Details).
  Error: the existing plain words from `api.ts` (e.g. DEF-001's "This phone could not be identified")
  plus **Try again**. The rest of Home always works.
- The visual-check fixture is a fixed event named "CS2113 Tutorial", 10:00–11:00, at 07:30. Test data only.

**Android back** (no back handling exists today, so Back leaves the app from every screen):
add one handler in the app frame: overlay open → close it; on Plan or Communicate → go to Home;
on Home → leave the app (Android's default). Inner screens (Add, Details, Chat) aren't handled yet,
so Back there also goes to Home; that's better than leaving the app, and full inner Back is a follow-up.

## Accessibility calls (deviations from the picture, smallest possible)

- **Selected tab icon is filled**, not duotone. Figma marks the selected tab with a `#E4EEFF` fill on
  white, which is about 1.1:1, below the 3:1 a state indicator needs (WCAG 1.4.11). The filled icon
  plus the blue word give a cue that isn't colour alone, as the current tab bar already does.
- Tiles, Voice conversation and tabs are single buttons whose label is their word; icons are hidden
  from screen readers. Tabs keep `role="tab"` and the selected state.
- Reading order: logo + name, Audio help, heading, the four tiles (row by row), Voice conversation,
  the card (eyebrow, title, time, Details), then the tabs.

## Approaches considered

1. **One HomeScreen plus small parts (tile, card) in the existing state-based frame** *(chosen)*:
   keeps the app's own navigation (a `useState` tab switch, no library), smallest change.
2. Add React Navigation: proper stacks and Back, but a new dependency and a rewrite of every flow.
   Too big for this task, and AGENTS.md asks for small changes.
3. Make Home an overlay over Today: avoids touching tabs, but the bar would be wrong and Home wouldn't
   be a real destination.

## Tests (test-first)

New `tests/screens/HomeScreen.test.tsx` and App tests for these checks, as listed in the request:

| ID | Check | ID | Check |
|---|---|---|---|
| HOME-01 | Opens on Home by default | HOME-13 | Home tab selected on launch |
| HOME-02 | Branding (logo + UniEnable) | HOME-14 | All three tabs work |
| HOME-03 | Audio help present and accessible | HOME-15 | Returning to Home works |
| HOME-04 | Heading "What do you need to do?" | HOME-16 | Guests can use Home |
| HOME-05 | Four tiles render | HOME-17 | Signed-in students can use Home |
| HOME-06 | Plan opens the Today flow | HOME-18 | Account still reachable |
| HOME-07 | Communicate opens the Talk flow | HOME-19 | Every control has role + label |
| HOME-08 | Voice conversation: chat + note | HOME-20 | Planner and Talk regression tests pass |
| HOME-09 | Card shows fixture data | HOME-21 | Navigate: Not available yet |
| HOME-10 | Details opens that task's details | HOME-22 | Find facilities: Not available yet |
| HOME-11 | Empty card state | HOME-23 | Large text doesn't hide actions |
| HOME-12 | API failure leaves Home usable | HOME-24 | Android Back behaves as above |

HOME-23 and HOME-24 are checked on the emulator; Jest checks their structure (no fixed heights; the
back handler's decisions) only.
Existing tests that assume "opens on Today" or "two tabs Today, Talk" are updated to the new start
and names, keeping every assertion's purpose (T-APP-01…04, T-APP-07, T-APP-M2, T-TAB-01/03,
T-AUTHUI-*, T-A11Y-01, journeys that press the Talk/Today tabs). The 61 checks in
`REAL_USER_E2E.md` aren't edited; where they say "Open Talk" the tester now opens Communicate,
noted in the QA report.

## Visual check

Render on the Android emulator (private API, frozen clock), screenshot: launch, populated card
(fixture), empty card, error card, Plan from Home, Communicate from Home, maximum text size, back to
Home via the bar. Compare side by side with `home.png` and with a pixel diff; fix and repeat.

**When the match is good enough** *(my call)*: at default text, every element's box (from the
emulator's layout dump, converted to dp) is within ±2 dp of the Figma value in the table above, and
every fill colour matches exactly. The pixel diff is a heat map to find mismatches, not a pass mark:
text anti-aliasing always differs. Known differences are excluded and listed: the time line's font,
the filled selected-tab icon, no venue, and the phone's own status bar. At most three fix rounds;
anything still off is reported, not hidden.
Populated-card shots need data the emulator can't load while DEF-001 stands, so that state is
checked in the web build (browsers have `crypto`) against the private API, and recorded as such.

## Left to the builder

Component split and file names (suggested `HomeScreen.tsx`, `components/HomeTile.tsx`,
`components/UpNextCard.tsx`, `screens/UnavailableScreen.tsx`), exact copy of the empty/loading text,
and how TodayFlow/TalkFlow accept a starting screen (an optional prop each).
