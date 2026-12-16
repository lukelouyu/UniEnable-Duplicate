# M1a: app shell and accessible TabBar: requirements and tests

Scope: the app frame only. Two tabs (Today, Talk), placeholder screens, font loading, safe areas.
No tasks, phrases, requests or services. Those come in M1b (Today) and M2 (Talk).
Sources: roadmap M1a, `startingkit/M1_FIRST_STEP.md` §6 and §9, `startingkit/DESIGN_GUIDE.md` §9.

## Requirements

| ID | Requirement |
|---|---|
| M1a-FR01 | The app opens on the **Today** tab. |
| M1a-FR02 | A bottom tab bar has exactly two tabs, **Today** then **Talk**, each with an icon and a word. |
| M1a-FR03 | Pressing a tab opens its screen; pressing the open tab changes nothing. |
| M1a-FR04 | Today and Talk show placeholder screens: one heading and one line, no requests. |
| M1a-FR05 | While the font loads, a busy loading screen shows. If the font fails, the app still opens with the phone's font (never a blank screen). |
| M1a-NFR01 | Screen readers: the bar is a `tablist`, each tab a `tab` with a name and a **selected** state, on native and on web. |
| M1a-NFR02 | Every tab is at least 48 × 48 px. The bar and tabs use minimum sizes, so they grow with large text instead of cutting it off. |
| M1a-NFR03 | The open tab is shown by more than colour: filled icon, light-blue background, blue bold word, and the selected state. |
| M1a-NFR04 | Keyboard (web): Tab reaches both tabs in order with a visible focus ring; Enter **and Space** press a tab. |
| M1a-NFR05 | No layout faults at 320×568, 360×800, 390×844, 430×932, 768×1024, 1024×768, 1280×800, 1440×900, at 200 % zoom, at WCAG reflow size (320×256) and with text doubled. |
| M1a-NFR06 | Content stays inside the safe area (notch, home indicator). |
| M1a-NFR07 | The shell makes no network requests. |
| M1a-NFR08 | Lint (Airbnb-style rules), typecheck and JSDoc on all new and changed code. |

## Acceptance criteria

| ID | Criterion | Checked by |
|---|---|---|
| AC01 | First render: Today selected, Talk not, Today heading shown | T-APP-01, browser |
| AC02 | Talk press → Talk heading, Talk selected, Today not | T-APP-02, browser |
| AC03 | Today press after Talk → back to Today | T-APP-03, browser |
| AC04 | Pressing the open tab: still one heading, same screen | T-APP-04, browser (Space on open tab) |
| AC05 | Font loading → busy view, no tabs; font error → app opens | T-APP-05, T-APP-06 |
| AC06 | `tablist` + 2 `tab`s with names, selected state on native (accessibilityState) and web (`aria-selected`) | T-TAB-01, T-TAB-02, browser accessibility tree |
| AC07 | Tabs ≥ 48 px, minimum sizes not fixed sizes | T-TAB-05, browser at every size |
| AC08 | Word shown on each tab | T-TAB-03, screenshots |
| AC09 | Space presses a tab; other keys don't; Enter not handled twice | T-TAB-06, T-TAB-07, browser keyboard run |
| AC10 | No overflow, overlap or clipping at all listed sizes | browser geometry check |
| AC11 | No `fetch` during render or tab switching | T-APP-07 |

## Test design

**Equivalence partitions**
- Open tab: `today` | `talk` (T-TAB-02, both).
- Tab pressed: the other tab | the open tab (T-APP-02/03 | T-APP-04).
- Font state: loading | loaded | failed (T-APP-05 | T-APP-01 | T-APP-06).
- Key pressed (T-TAB-06):
  - Space: `' '`, or `'Spacebar'` in old browsers.
  - Enter, which Pressable handles itself and must not be handled twice.
  - Any other key: `'a'`.
  - No key value at all.

**Boundary values**
- Smallest phone width, 320 px.
- Shortest reflow height, 256 px.
- Tab size exactly at or above the 48 px minimum.
- Text at 1× and at 2×.

## Traceability

| Requirement | Tests |
|---|---|
| FR01 | T-APP-01 |
| FR02 | T-TAB-01, T-TAB-03 |
| FR03 | T-TAB-04, T-APP-02, T-APP-03, T-APP-04 |
| FR04 | T-APP-01, T-APP-02, T-APP-07 |
| FR05 | T-APP-05, T-APP-06 |
| NFR01 | T-TAB-01, T-TAB-02; browser accessibility tree (`aria-selected`) |
| NFR02 | T-TAB-05; browser at 8 sizes + doubled text |
| NFR03 | T-TAB-02, T-TAB-03; screenshots |
| NFR04 | T-TAB-06, T-TAB-07; browser keyboard run |
| NFR05 | Browser geometry check (results in DEVELOPMENT_PROGRESS.md) |
| NFR06 | `SafeAreaView` with all four edges in `App.tsx`. Insets are 0 on web and in the test mock, so **not proven until a device run** |
| NFR07 | T-APP-07 |
| NFR08 | `npm run check` |
