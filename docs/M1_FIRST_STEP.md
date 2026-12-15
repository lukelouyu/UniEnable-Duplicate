# M1 — Your first step: the app frame and the Today screen

This is a **follow-along tutorial** for milestone **M1** in [WORKFLOW.md](WORKFLOW.md#32-week-1-1420-dec-set-up-learn-first-win). You'll build the first thing a student sees when they open UniEnabler: the **Today** screen and the **tab bar** at the bottom.

Do the sections in order: each one is one step. Type the code yourself instead of copy-pasting, because typing is how you learn it. If you get stuck, every file's complete code is in this page, so you can compare.

**Before you start**, you need:
- The app running on your computer ([TEAMMATE_GUIDE section 3](TEAMMATE_GUIDE.md#3-run-the-app)).
- To have read [TEAMMATE_GUIDE sections 4.1–4.9](TEAMMATE_GUIDE.md#4-learn-how-to-code-in-react-native).

**Time:** about one afternoon. Do it with Luke on a screen-share the first time.

## Contents

- [1. What you'll build](#1-what-youll-build)
- [2. The files you'll touch](#2-the-files-youll-touch)
- [3. Look, plan and make a branch](#3-look-plan-and-make-a-branch)
   - [3.1 Look at the design](#31-look-at-the-design)
   - [3.2 Cut it into blocks](#32-cut-it-into-blocks)
   - [3.3 Make a branch](#33-make-a-branch)
- [4. Install the font and icons](#4-install-the-font-and-icons)
- [5. Put on the Figma theme](#5-put-on-the-figma-theme)
- [6. Build the tab bar (block G)](#6-build-the-tab-bar-block-g)
- [7. Build the task card (the block used in D and E)](#7-build-the-task-card-the-block-used-in-d-and-e)
- [8. Build the Today screen (blocks A–F)](#8-build-the-today-screen-blocks-af)
- [9. The Talk placeholder and the new App.tsx](#9-the-talk-placeholder-and-the-new-apptsx)
   - [9.1 The Talk placeholder](#91-the-talk-placeholder)
   - [9.2 Replace App.tsx](#92-replace-apptsx)
- [10. Run it and test it](#10-run-it-and-test-it)
- [11. Spot the difference and accessibility](#11-spot-the-difference-and-accessibility)
- [12. Save and send for review](#12-save-and-send-for-review)
- [13. If something goes wrong](#13-if-something-goes-wrong)
- [14. What you learned, and what's next](#14-what-you-learned-and-whats-next)

---

## 1. What you'll build

When you finish, the app will:

- **open on the Today screen**, which looks like the Figma frame `Today · Do next`;
- have a **tab bar** with two tabs: **Today** and **Talk**;
- change the title when you tap **Today / Tomorrow / 7 days**;
- show a simple placeholder on the **Talk** tab (you build the real one in M2).

The tasks are **fake data** typed into the code for now. In M6 they'll come from the API.

![The Figma design next to the finished app](images/m1-compare.png)

The finished screen is **not 100% the same as Figma**, and that's on purpose:

| In Figma | In your app | Why |
|---|---|---|
| ‹ Back at the top left | no Back | Today is a main tab. There's nowhere to go back to |
| 🔍 All activities | not there | Search isn't in the MVP |
| "Optimize my plan" | **Plan my day** | the [glossary](WORKFLOW.md#9-words-to-use-glossary) word wins |
| "Fixed" | **Set time** | the glossary word wins |
| ? How Pomodoro works | not there | The focus timer isn't in the MVP |
| 4 tabs | 2 tabs (Today, Talk) | Navigate and Settings come later |

<sub>[↑ Back to contents](#contents)</sub>

---

## 2. The files you'll touch

```
apps/mobile/
  App.tsx                      ← REPLACE: the app's starting point (section 9)
  app.json                     ← changes by itself in section 4 (that's OK)
  package.json                 ← changes by itself in section 4 (that's OK)
  src/
    theme.ts                   ← REPLACE with the Figma theme (section 5)
    components/
      TabBar.tsx               ← STARTER: the bottom tab bar (section 6)
      TaskCard.tsx             ← STARTER: one white task card (section 7)
    screens/
      TodayScreen.tsx          ← STARTER: the Today screen (section 8)
      TalkScreen.tsx           ← STARTER: a placeholder for now (section 9)
```

**STARTER** means the file is already in the repo, with a placeholder and a TODO note, so you don't need to create it. You replace what's inside. (A map of every file is in `apps/mobile/src/README.md`.)

The old screens (`HomeScreen`, `MapScreen`, `PlanScreen`, `CommunicateScreen`, `SensorsScreen`) **stay in the folder**. We just stop showing them. **Don't delete them**, because we'll reuse parts later.

<sub>[↑ Back to contents](#contents)</sub>

---

## 3. Look, plan and make a branch

### 3.1 Look at the design

1. Open the Figma file. Find the section **06 · What to do next**, then the frame **Today · Do next**.
2. Also look at the picture below (it's `design/resources/screens/mvp/04-tasks-what-to-do-next.png`). The **first phone** is the one you build in M1.

   ![What to do next: three phone screens. 1, Today. 2, Tomorrow. 3, Next seven days.](../design/resources/screens/mvp/04-tasks-what-to-do-next.png)

   🔗 **[Open in Figma: 06 · What to do next](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-50)**

3. Find the frame **`S017 · Today · Do next · Button map`** under it. It shows where each button goes. In M1, most buttons don't go anywhere yet. That's fine.

### 3.2 Cut it into blocks

Write this list on paper. It's your to-do list:

```
┌─────────────────────────────┐
│            [+ Add activity] │  A  top row: one soft button on the right
│ Today's Plan                │  B  title
│ [✓ Today][Tomorrow][7 days] │  C  date chips
│ Do next                     │  D  section title + 3 task cards
│ ┌ 1. Study session      › ┐ │
│ ┌ 2. Review slides      › ┐ │
│ ┌ 3. Read chapter 3     › ┐ │
│ Schedule                    │  E  section title + 1 task card
│ ┌ CS2113 Tutorial       › ┐ │
│ [      Plan my day       ]  │  F  the main blue button
├─────────────────────────────┤
│   [Today]        Talk       │  G  tab bar
└─────────────────────────────┘
```

💡 **Blocks D and E use the same card.** So you build the card **once**, as `TaskCard`, and use it 4 times.

### 3.3 Make a branch

```powershell
git checkout main
git pull upstream main
git push origin main
npm install
git checkout -b app/m1-today-and-tabs
```

This gets Luke's latest code onto your computer and your fork, then makes your branch. (Haven't forked and cloned yet? Do [TEAMMATE_GUIDE section 2](TEAMMATE_GUIDE.md#2-get-the-code-fork-and-clone) first. What each line does: [section 6.1](TEAMMATE_GUIDE.md#61-every-time-you-start-a-new-piece-of-work).)

<sub>[↑ Back to contents](#contents)</sub>

---

## 4. Install the font and icons

```powershell
cd apps/mobile
npx expo install expo-font @expo-google-fonts/atkinson-hyperlegible react-native-svg phosphor-react-native
cd ../..
```

| Package | What it gives us |
|---|---|
| `expo-font` + `@expo-google-fonts/atkinson-hyperlegible` | the Figma font, Atkinson Hyperlegible |
| `react-native-svg` | lets the phone draw icons |
| `phosphor-react-native` | the Phosphor icons from Figma (`calendar-blank`, `chats-circle`…) |

This **changes 3 files by itself**: `package.json`, `package-lock.json` (in the root) and `app.json` (it adds `"expo-font"` to `"plugins"`). That's expected. Commit them with your work.

> You may see a warning that ends with `npm audit fix`. **Ignore it. Don't run `npm audit fix --force`**, because it can break the Expo versions.

<sub>[↑ Back to contents](#contents)</sub>

---

## 5. Put on the Figma theme

1. Open `design/resources/theme.figma.ts`, select everything, and copy it.
2. Open `apps/mobile/src/theme.ts`, select everything, and paste over it. Save.

That gives you:
- `C`, the colours: `C.primary` (blue), `C.ink` (dark text), `C.muted` (grey text)…
- `S`, the ready-made styles: `S.h1`, `S.card`, `S.chip`, `S.tabBar`…
- `F`, the font names, and `SIZE`, the standard sizes.

The full list is in [design guide section 7](../design/resources/README.md#7-your-colour-and-style-box).

<sub>[↑ Back to contents](#contents)</sub>

---

## 6. Build the tab bar (block G)

Open the starter file `apps/mobile/src/components/TabBar.tsx`. It's already there, with a TODO note at the top. **Delete everything in it**, then paste this:

```tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarBlank, ChatsCircle, type IconProps } from 'phosphor-react-native';
import { C, S, SIZE } from '../theme';

// The names of our tabs. TypeScript will warn you if you type a name that isn't here.
export type TabId = 'today' | 'talk';

// One row per tab: its id, the word under the icon, and the icon (from Figma's layer names).
const TABS: { id: TabId; label: string; Icon: React.ComponentType<IconProps> }[] = [
  { id: 'today', label: 'Today', Icon: CalendarBlank },
  { id: 'talk', label: 'Talk', Icon: ChatsCircle }
];

type TabBarProps = {
  current: TabId;                  // which tab is open now
  onChange: (tab: TabId) => void;  // what to do when a tab is tapped
};

export function TabBar({ current, onChange }: TabBarProps) {
  return (
    <View style={S.tabBar} accessibilityRole="tablist">
      {TABS.map(({ id, label, Icon }) => {
        const selected = id === current;
        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            style={({ pressed }) => [S.tab, selected && S.tabSelected, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Icon size={SIZE.tabIcon} color={selected ? C.primary : C.ink} weight={selected ? 'fill' : 'regular'} />
            <Text style={[S.tabText, selected && S.tabTextSelected]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
```

**What's going on:**
- `TabId` is the list of allowed tab names. If you type `'tody'` by mistake, VS Code underlines it in red.
- `TABS` is a list. To add a tab later, you add one line here.
- `TABS.map(...)` makes one button per tab ([section 4.5](TEAMMATE_GUIDE.md#45-showing-a-list)).
- `selected && S.tabSelected` adds the light-blue background **only** on the open tab ([section 4.6](TEAMMATE_GUIDE.md#46-showing-something-only-sometimes)).
- The icon is filled when its tab is open, so the difference isn't **only** colour.
- `accessibilityRole="tab"` and `accessibilityState={{ selected }}` tell TalkBack / VoiceOver "Today, tab, selected".

<sub>[↑ Back to contents](#contents)</sub>

---

## 7. Build the task card (the block used in D and E)

Open the starter file `apps/mobile/src/components/TaskCard.tsx`. It's already there, with a TODO note at the top. **Delete everything in it**, then paste this:

```tsx
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { C, S } from '../theme';

type TaskCardProps = {
  title: string;        // "1.  Study session"
  detail: string;       // "Must do · Due today"
  onPress: () => void;  // what happens when the card is tapped
};

// The white task card from Figma "Today · Do next": 74 tall, corners 16,
// a bold title, a grey line under it, and a › on the right.
export function TaskCard({ title, detail, onPress }: TaskCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityHint="Opens the task details"
      style={({ pressed }) => [S.card, S.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={S.h3}>{title}</Text>
        <Text style={S.muted}>{detail}</Text>
      </View>
      <Text aria-hidden style={[S.h2, { color: C.primary }]}>›</Text>
    </Pressable>
  );
}
```

**What's going on:**
- It takes 3 **props**: `title`, `detail` and `onPress` ([section 4.8](TEAMMATE_GUIDE.md#48-passing-data-into-a-component-props)).
- `[S.card, S.row]` means: card style **plus** "put things side by side".
- `flex: 1` on the text box makes it take all the space, which pushes the `›` to the right edge.
- `aria-hidden` on `›`: it's decoration, so screen readers skip it.
- `accessibilityLabel` reads the title **and** detail together, e.g. "1. Study session. Must do · Due today".

<sub>[↑ Back to contents](#contents)</sub>

---

## 8. Build the Today screen (blocks A–F)

Open the starter file `apps/mobile/src/screens/TodayScreen.tsx`. It's already there, with a TODO note at the top. **Delete everything in it**, then paste the code below.

**Build it one block at a time:** type the fake data and block B (the title) first, save, and look at your phone. Then add block C, save, look. Then D… This way, when something breaks, you know which block did it.

The finished file:

```tsx
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { PrimaryButton } from '../components/UI';
import { TaskCard } from '../components/TaskCard';
import { S } from '../theme';

// ---------- Fake data ----------
// Copied from the Figma frame "Today · Do next". In M6 this comes from the API instead.
type Range = 'today' | 'tomorrow' | 'week';
type Task = { id: string; name: string; detail: string };

const DO_NEXT: Task[] = [
  { id: 't1', name: 'Study session', detail: 'Must do · Due today' },
  { id: 't2', name: 'Review slides', detail: 'Should do · Before the tutorial' },
  { id: 't3', name: 'Read chapter 3', detail: 'Nice to do · 20 minutes free' }
];
const SCHEDULE: Task[] = [
  { id: 'c1', name: 'CS2113 Tutorial', detail: '10:00 – 11:00 · Set time' }
];

// The three chips, and the screen title each one shows.
const RANGES: { id: Range; label: string; title: string }[] = [
  { id: 'today', label: 'Today', title: "Today's Plan" },
  { id: 'tomorrow', label: 'Tomorrow', title: "Tomorrow's Plan" },
  { id: 'week', label: '7 days', title: 'Next 7 days' }
];

// ---------- The screen ----------
export function TodayScreen() {
  // Which chip is picked. The screen redraws when this changes.
  const [range, setRange] = useState<Range>('today');
  const title = RANGES.find((r) => r.id === range)!.title;

  const openTask = (task: Task) => {
    console.log('Open task', task.name); // M8 will open the task details screen here
  };

  return (
    <ScrollView contentContainerStyle={S.scroll}>
      {/* Block A: the top row */}
      <View style={[S.row, { justifyContent: 'flex-end' }]}>
        <Pressable
          onPress={() => console.log('Add activity')} // M7 will open "Add a task" here
          accessibilityRole="button"
          accessibilityLabel="Add activity"
          style={({ pressed }) => [S.buttonSoft, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={S.buttonSoftText}>+ Add activity</Text>
        </Pressable>
      </View>

      {/* Block B: the title */}
      <Text accessibilityRole="header" style={S.h1}>{title}</Text>

      {/* Block C: the date chips. S.wrap lets them move to a new line with very big text */}
      <View style={S.wrap}>
        {RANGES.map((r) => {
          const selected = r.id === range;
          return (
            <Pressable
              key={r.id}
              onPress={() => setRange(r.id)}
              accessibilityRole="button"
              accessibilityLabel={r.label}
              accessibilityState={{ selected }}  // phones: TalkBack / VoiceOver say "selected"
              aria-pressed={selected}            // web: screen readers say "pressed"
              style={[S.chip, selected && S.chipSelected]}
            >
              <Text style={S.chipText}>{selected ? `✓ ${r.label}` : r.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Block D: "Do next" and its 3 task cards */}
      <Text accessibilityRole="header" style={S.h2}>Do next</Text>
      {DO_NEXT.map((task, index) => (
        <TaskCard key={task.id} title={`${index + 1}.  ${task.name}`} detail={task.detail} onPress={() => openTask(task)} />
      ))}

      {/* Block E: "Schedule" */}
      <Text accessibilityRole="header" style={S.h2}>Schedule</Text>
      {SCHEDULE.map((task) => (
        <TaskCard key={task.id} title={task.name} detail={task.detail} onPress={() => openTask(task)} />
      ))}

      {/* Block F: the main button. Only one solid blue button per screen */}
      <PrimaryButton title="Plan my day" onPress={() => console.log('Plan my day')} />
    </ScrollView>
  );
}
```

**What's going on:**
- **Fake data at the top** (`DO_NEXT`, `SCHEDULE`) keeps the screen code clean. In M6, you'll replace these two lists with data from the API, and the rest of the screen stays the same.
- `useState<Range>('today')` remembers which chip is picked. Tapping a chip calls `setRange`, and the screen redraws with the new title.
- `RANGES.find(...)!.title` finds the title for the picked chip. The `!` tells TypeScript "I'm sure it exists".
- The chips use `S.wrap` (not `S.row`), so with very big text they move onto a new line instead of being squashed.
- The selected chip shows **✓**, so being selected isn't shown only by colour.
- `` `${index + 1}.  ${task.name}` `` builds the text "1.  Study session". The backticks let you put code inside `${ }`.
- `console.log(...)` is a placeholder. Tap a card, and you'll see "Open task Study session" in the terminal. Later milestones replace these.
- `PrimaryButton` is our existing button from `UI.tsx`. Reuse, don't rebuild.

<sub>[↑ Back to contents](#contents)</sub>

---

## 9. The Talk placeholder and the new App.tsx

### 9.1 The Talk placeholder

Open the starter file `apps/mobile/src/screens/TalkScreen.tsx`. It's already there, with a TODO note at the top. **Delete everything in it**, then paste this:

```tsx
import React from 'react';
import { ScrollView, Text } from 'react-native';
import { S } from '../theme';

// A placeholder, so the Talk tab has something to show.
// In M2 you replace this with the phrase cards.
export function TalkScreen() {
  return (
    <ScrollView contentContainerStyle={S.scroll}>
      <Text accessibilityRole="header" style={S.h1}>Talk</Text>
      <Text style={S.body}>Phrase cards are coming in milestone M2.</Text>
    </ScrollView>
  );
}
```

### 9.2 Replace App.tsx

Open `apps/mobile/App.tsx`, **delete everything**, and type this:

```tsx
import React, { useState } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { TabBar, type TabId } from './src/components/TabBar';
import { TodayScreen } from './src/screens/TodayScreen';
import { TalkScreen } from './src/screens/TalkScreen';
import { S } from './src/theme';

export default function App() {
  // 1. Load the Figma font.
  const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });

  // 2. Remember which tab is open. The app starts on Today.
  const [tab, setTab] = useState<TabId>('today');

  // 3. Show nothing for a moment until the font is ready.
  if (!fontsLoaded) return null;

  // 4. The app: the open screen on top, the tab bar at the bottom.
  return (
    <SafeAreaProvider>
      <SafeAreaView style={S.screen} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        <View style={S.flex}>
          {tab === 'today' && <TodayScreen />}
          {tab === 'talk' && <TalkScreen />}
        </View>
        <TabBar current={tab} onChange={setTab} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
```

**What's going on:**
- `useFonts(...)` loads the Figma font. Until it's ready, `return null` shows nothing for a split second.
- `useState<TabId>('today')`: **this is what makes the app open on Today.**
- `{tab === 'today' && <TodayScreen />}` shows the Today screen only when the Today tab is open.
- `<TabBar current={tab} onChange={setTab} />` passes the open tab **into** the tab bar, and gives it `setTab` so it can change the tab.
- `SafeAreaView` keeps things away from the phone's notch and the bottom edge.

> 🧹 The old `App.tsx` loaded data for 5 screens. That's gone for now. Each MVP screen will get its own data in later milestones (M4 for phrases, M6 for tasks).

<sub>[↑ Back to contents](#contents)</sub>

---

## 10. Run it and test it

```powershell
npm run dev
```

Open http://localhost:8081, or scan the QR code with `npm run dev:mobile` on your phone. If it looks strange, restart with a clean cache: `cd apps/mobile`, then `npx expo start -c`.

**✅ Check each one:**

| Do this | You should see |
|---|---|
| Open the app | the **Today's Plan** screen, blue, with the rounded Atkinson font |
| Tap **Tomorrow** | the title changes to **Tomorrow's Plan**, and the ✓ moves |
| Tap **7 days** | **Next 7 days** |
| Tap a task card | `Open task Study session` in the terminal (or in the browser's console, F12) |
| Tap **Talk** in the tab bar | the Talk placeholder. The Talk tab turns light blue and its icon fills in |
| Tap **Today** | back to Today |

<sub>[↑ Back to contents](#contents)</sub>

---

## 11. Spot the difference and accessibility

**Compare with Figma.** Put your screen next to `screens/mvp/04-tasks-what-to-do-next.png` and go through the [spot-the-difference list](../design/resources/README.md#11-the-spot-the-difference-check). The only differences should be the ones in the table in [section 1](#1-what-youll-build).

**Accessibility check on your phone:**
- [ ] **Biggest text:** phone Settings → Display / Accessibility → font size to the maximum. Does everything still fit? (The chips may move to two lines. That's OK.)
- [ ] **TalkBack** (Android) or **VoiceOver** (iPhone): swipe through the screen. You should hear "Add activity, button", "Today's Plan, heading", "Today, button, selected"…, and "Today, tab, selected" for the tab bar.
- [ ] Nothing you can tap is smaller than 48.

<sub>[↑ Back to contents](#contents)</sub>

---

## 12. Save and send for review

```powershell
npm run typecheck
```

It should finish with **no errors**. Then:

```powershell
git add apps/mobile package-lock.json
git status
git commit -m "M1: Today screen with fake data, Today/Talk tab bar, Figma theme and font"
git push -u origin app/m1-today-and-tabs
```

Run `git status` before you commit, to check the list is what you expect: the 4 starter files you filled in, `App.tsx`, `theme.ts`, `app.json`, `package.json` and `package-lock.json`.

This uploads your branch to **your fork**. Now open the pull request, step by step, like in [TEAMMATE_GUIDE section 6.3](TEAMMATE_GUIDE.md#63-when-its-ready-for-review-push-and-open-a-pull-request) (Step C):

1. Open your fork on GitHub and click **Compare & pull request**.
2. Check the 4 boxes: **base repository `lukelouyu/UniEnabler`, base `main`** ← **head repository `YOUR-NAME/UniEnabler`, compare `app/m1-today-and-tabs`**.
3. Title: `M1: Today screen and Today/Talk tab bar`.
4. Click **Create pull request**.

In the description, write:
- what you built (copy the list from [section 1](#1-what-youll-build));
- a screenshot of your Today screen next to the Figma picture;
- anything you weren't sure about.

Move the M1 card to **Review** on the board. 🎉

<sub>[↑ Back to contents](#contents)</sub>

---

## 13. If something goes wrong

| You see | Fix |
|---|---|
| `Unable to resolve module phosphor-react-native` (or `@expo-google-fonts/…`) | You ran the install outside `apps/mobile`, or Expo was already running. Do [section 4](#4-install-the-font-and-icons) again, then `npx expo start -c` |
| The text is in the normal phone font, not Atkinson | Check the names in `useFonts({ … })` in `App.tsx`. They must match `F` in `theme.ts` exactly: `AtkinsonHyperlegible_400Regular` and `AtkinsonHyperlegible_700Bold` |
| A blank white screen | The font is still loading, or there's an error. Look at the terminal for red text |
| `Text strings must be rendered within a <Text> component` | Some words are directly inside a `<View>` or `<Pressable>`. Wrap them in `<Text>` |
| Red underline: `Property 'tabBar' does not exist` | `theme.ts` is still the old one. Do [section 5](#5-put-on-the-figma-theme) |
| Red underline on `'tody'` or another tab name | A typo. The allowed names are in `TabId` |
| "✓ Tomorrow" breaks onto two lines | The chip has `flex: 1`. Remove it, because chips should be as wide as their words |

Still stuck after 30 minutes? Send Luke a screenshot of the error **and** the file it names.

<sub>[↑ Back to contents](#contents)</sub>

---

## 14. What you learned, and what's next

You used: **components** (`TabBar`, `TaskCard`), **props**, **state** (`useState`), **lists** (`.map`), **showing something only sometimes** (`&&`), the **theme**, **icons**, a **custom font**, and **accessibility** props.

**About saving:** M1 saves nothing, on purpose. In this app, saved information always lives on **Luke's server**, never on the phone. Later, when tasks really get saved (M7–M10), you'll first build each screen without saving and then connect it to the API: [TEAMMATE_GUIDE section 7.5](TEAMMATE_GUIDE.md#75-saving-always-on-lukes-server-never-on-the-phone).

**Next: M2, the Talk phrase cards.** You'll replace `TalkScreen.tsx` with a grid of 9 phrase cards. Follow [design guide section 8](../design/resources/README.md#8-build-a-block-the-phrase-card), with the words from `design/resources/phrases.json`. It works exactly like `TaskCard`: build one card, then `.map` it.

<sub>[↑ Back to contents](#contents)</sub>
