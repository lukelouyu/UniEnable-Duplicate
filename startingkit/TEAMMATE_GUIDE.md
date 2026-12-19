# UniEnabler 2.0 — Getting started (for the frontend teammate)

This guide takes you from an empty computer to the UniEnabler app running on your phone, with data coming from the team's API. Do the parts in order. Each step ends with a **✅ Check**. Don't go to the next step until the check works.

If you are stuck for more than 30 minutes on one step, message Luke with a screenshot of the error.

**Ready to build your first screen?** Follow [M1_FIRST_STEP.md](M1_FIRST_STEP.md): a step-by-step tutorial with all the code for the Today screen and the tab bar.

**What to build, and in what order?** See [WORKFLOW.md](WORKFLOW.md): the app map, the build order week by week (start with the Talk screen), and the steps for finishing each screen.

**Working on "Plan my day" (the task optimisation algorithm)?** Follow [PLANNER_ALGORITHM.md](PLANNER_ALGORITHM.md): how it works, with a real example, and two practice changes with tests.

**Building screens from the Figma design?** Use the design kit and its step-by-step guide: [design/README.md](design/README.md). It has the colours, fonts, icons, logo and pictures of every screen.

## Contents

- [1. Install the tools](#1-install-the-tools) *(30 min)*
- [2. Get the code (fork and clone)](#2-get-the-code-fork-and-clone) *(15 min)*
   - [2.1 Fork Luke's repo (on the GitHub website)](#21-fork-lukes-repo-on-the-github-website)
   - [2.2 Clone your fork (onto your computer)](#22-clone-your-fork-onto-your-computer)
   - [2.3 Connect Luke's repo as "upstream"](#23-connect-lukes-repo-as-upstream)
   - [2.4 Open it in VS Code](#24-open-it-in-vs-code)
   - [2.5 What's in the repo](#25-whats-in-the-repo)
- [3. Run the app](#3-run-the-app) *(15 min)*
   - [3.1 Download the libraries](#31-download-the-libraries)
   - [3.2 Start the app](#32-start-the-app)
   - [3.3 Open it on your phone](#33-open-it-on-your-phone)
   - [3.4 Common problems](#34-common-problems)
   - [3.5 On a Mac: the iOS Simulator and a real iPhone](#35-on-a-mac-the-ios-simulator-and-a-real-iphone)
- [4. Learn how to code in React Native](#4-learn-how-to-code-in-react-native) *(week 1)*
   - [4.1 What React Native is, in one paragraph](#41-what-react-native-is-in-one-paragraph)
   - [4.2 How a screen file is built](#42-how-a-screen-file-is-built)
   - [4.3 The building blocks you'll use most](#43-the-building-blocks-youll-use-most)
   - [4.4 Styling and layout](#44-styling-and-layout)
   - [4.5 Showing a list](#45-showing-a-list)
   - [4.6 Showing something only sometimes](#46-showing-something-only-sometimes)
   - [4.7 Typing into a box (a form)](#47-typing-into-a-box-a-form)
   - [4.8 Passing data into a component (props)](#48-passing-data-into-a-component-props)
   - [4.9 Accessibility: required on every screen](#49-accessibility-required-on-every-screen)
   - [4.10 Official tutorials](#410-official-tutorials)
   - [4.11 Your first real task: make a phrase card speak](#411-your-first-real-task-make-a-phrase-card-speak)
   - [4.12 How to work on any new screen](#412-how-to-work-on-any-new-screen)
   - [4.13 Finding and fixing errors](#413-finding-and-fixing-errors)
   - [4.14 Cheat sheet](#414-cheat-sheet)
- [5. Use an AI helper (Claude Code or Codex)](#5-use-an-ai-helper-claude-code-or-codex) *(20 min)*
   - [5.1 Option A: Claude Code](#51-option-a-claude-code)
   - [5.2 Option B: Codex (OpenAI)](#52-option-b-codex-openai)
   - [5.3 How to ask well](#53-how-to-ask-well)
- [6. Save and share your work (branch, push, pull request)](#6-save-and-share-your-work) *(20 min)*
   - [6.1 Every time you start a new piece of work](#61-every-time-you-start-a-new-piece-of-work)
   - [6.2 While working: save often](#62-while-working-save-often)
   - [6.3 When it's ready for review: push and open a pull request](#63-when-its-ready-for-review-push-and-open-a-pull-request)
   - [6.4 When Luke asks for changes](#64-when-luke-asks-for-changes)
   - [6.5 If GitHub says "This branch has conflicts"](#65-if-github-says-this-branch-has-conflicts)
   - [6.6 After Luke merges it: clean up](#66-after-luke-merges-it-clean-up)
- [7. Get data from the API link](#7-get-data-from-the-api-link) *(30 min)*
   - [7.1 Look at the data in your browser first](#71-look-at-the-data-in-your-browser-first)
   - [7.2 Tell the app to use that link](#72-tell-the-app-to-use-that-link)
   - [7.3 How the code fetches data](#73-how-the-code-fetches-data)
   - [7.4 If the data doesn't show](#74-if-the-data-doesnt-show)
   - [7.5 Saving: always on Luke's server, never on the phone](#75-saving-always-on-lukes-server-never-on-the-phone)
- [8. Who to ask](#8-who-to-ask)

---

## 1. Install the tools

You do **not** install "React Native" by itself. React Native and Expo come with the project. [Step 3.1](#31-download-the-libraries) (`npm install`) downloads them for you. You only need these tools:

| Tool | What it's for | Get it |
|---|---|---|
| **Git** | Downloads the code and saves your changes | https://git-scm.com/downloads |
| **Node.js 24 LTS** | Runs JavaScript on your computer. Also installs `npm`, which downloads libraries | https://nodejs.org (pick the **LTS** button) |
| **VS Code** | The editor you write code in | https://code.visualstudio.com |
| **Expo Go** (on your phone) | Opens the app on your phone, with no app store upload needed | App Store / Google Play: search "Expo Go" |
| **GitHub account** | Where the code lives | https://github.com/signup |

**On Windows** you can install the first three at once. Open **PowerShell** (Start menu → type "PowerShell") and run:

```powershell
winget install Git.Git OpenJS.NodeJS.LTS Microsoft.VisualStudioCode
```

**On a Mac**, download the installers from the links above.

When the installs finish, **close PowerShell or Terminal and open it again**, so it finds the new tools.

**✅ Check:** run these three commands. Each one should print a version number:

```powershell
git --version
node --version
npm --version
```

`node --version` must be **v22.13 or higher** (v24 is best).

Then tell Git who you are. Use the same email as your GitHub account:

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Finally, make a free GitHub account at https://github.com/signup (if you don't have one), and send Luke your **GitHub username**. You **don't** need an invite: in [section 2](#2-get-the-code-fork-and-clone) you make your own copy of the repo (a **fork**).

<sub>[↑ Back to contents](#contents)</sub>

---

## 2. Get the code (fork and clone)

Luke's repo (the **main** copy of the app) is here:
**https://github.com/lukelouyu/UniEnabler**

You don't change Luke's repo directly. Instead you make **your own copy** of it, work in your copy, and then ask Luke to take your changes. Three new words:

| Word | What it means |
|---|---|
| **Fork** | Make **your own copy** of Luke's repo, on the GitHub website. You do this **once**. |
| **Clone** | Download **your** copy from GitHub onto **your computer**, so you can code. You do this **once**. |
| **Pull request (PR)** | Ask Luke: *"Please take these changes from my copy into yours."* You do this **after every piece of work** ([section 6](#6-save-and-share-your-work)). |

This is how the three copies connect:

```
                 ① FORK (once, on GitHub)
 Luke's repo  ──────────────────────────────▶  your fork
 lukelouyu/UniEnabler                           YOUR-NAME/UniEnabler
 nickname: "upstream"                           nickname: "origin"
       ▲                                              │  ▲
       │ ④ PULL REQUEST                     ② CLONE   │  │ ③ PUSH
       │ (Luke reviews it and merges it)      (once)  ▼  │ (after work)
       └────────── your fork  ◀──────────  your computer: C:\dev\unienabler
                                               (where you write code)
```

- **origin** = your fork. You **push** your work here.
- **upstream** = Luke's repo. You **get** Luke's new code from here, and send pull requests to it. You never push to it.

### 2.1 Fork Luke's repo (on the GitHub website)

1. Sign in at https://github.com.
2. Open **https://github.com/lukelouyu/UniEnabler**.
3. At the top right, click the **Fork** button (next to **Star**).
4. A page called **Create a new fork** opens:
   - **Owner**: you (your GitHub name).
   - **Repository name**: leave it as `UniEnabler`.
   - Leave **Copy the `main` branch only** ticked.
   - Click the green **Create fork** button.
5. Wait a few seconds.

**✅ Check:** the address in your browser is now `https://github.com/YOUR-NAME/UniEnabler`, and under the name it says **forked from lukelouyu/UniEnabler**.

### 2.2 Clone your fork (onto your computer)

> ⚠️ **Don't put the project inside OneDrive, iCloud or Google Drive.** The project downloads thousands of small files. Cloud sync slows everything down and can break them. Use a plain folder such as `C:\dev`.

1. On **your fork's** page, click the green **<> Code** button.
2. Choose the **HTTPS** tab and click the 📋 **copy** icon. The link looks like `https://github.com/YOUR-NAME/UniEnabler.git`.
   ⚠️ Check it has **your** name in it, not `lukelouyu`. If it says `lukelouyu`, you're on Luke's page, not your fork.
3. Open **PowerShell** (or the terminal in VS Code) and type these lines one at a time. In the third line, **paste your link** (right-click pastes in PowerShell):

```powershell
mkdir C:\dev
cd C:\dev
git clone https://github.com/YOUR-NAME/UniEnabler.git unienabler
cd unienabler
```

`git clone` downloads your fork into a new folder called `unienabler`. The first time, a GitHub sign-in window may appear. Sign in with your browser.

**✅ Check:** the last lines say `Receiving objects: 100%` and `Resolving deltas: 100%`, with no `fatal:` error.

### 2.3 Connect Luke's repo as "upstream"

Your computer already knows your fork. Its nickname is `origin`. Now tell it about Luke's repo too, so you can get his new code later. Still inside the `unienabler` folder, type:

```powershell
git remote add upstream https://github.com/lukelouyu/UniEnabler.git
git remote -v
```

**✅ Check:** you see 4 lines like these:

```
origin    https://github.com/YOUR-NAME/UniEnabler.git (fetch)
origin    https://github.com/YOUR-NAME/UniEnabler.git (push)
upstream  https://github.com/lukelouyu/UniEnabler.git (fetch)
upstream  https://github.com/lukelouyu/UniEnabler.git (push)
```

If `origin` shows `lukelouyu`, you cloned Luke's repo instead of your fork. Fix it with:
`git remote set-url origin https://github.com/YOUR-NAME/UniEnabler.git`

### 2.4 Open it in VS Code

```powershell
code .
```

**✅ Check:** in VS Code's file list on the left you can see `apps`, `docs`, `design`, `README.md` and `package.json`.

You've finished forking and cloning. You never need to do 2.1–2.3 again.

### 2.5 What's in the repo

```
unienabler/
  startingkit/           ← 👉 START HERE: all the guides, the design kit and pictures
    README.md            ← the list of guides, in the order to read them
    design/              ← Figma file, slides, screen pictures, logo, phrases
  apps/
    mobile/              ← YOUR AREA: the React Native (Expo) app
      App.tsx            ← STARTER: switches between Today and Talk (M1 replaces it)
      assets/            ← the app icon
      src/README.md      ← a map of every file in src/: read it first
      src/screens/       ← one file per screen
        TodayScreen.tsx, TalkScreen.tsx  ← STARTER files for M1
      src/components/    ← blocks used on many screens
        UI.tsx           ← ready-made buttons, chips, messages
        TabBar.tsx, TaskCard.tsx         ← STARTER files for M1
      src/api.ts         ← the ONE place that talks to the API
      src/theme.ts       ← the Figma colours, font and styles
      src/scheduler.ts   ← the "Plan my day" algorithm (Luke's, see PLANNER_ALGORITHM.md)
      src/*.test.ts      ← tests: npm run test:plan
      scripts/try-plan.ts  ← a practice day for the planner: npm run try:plan
    api/                 ← Luke's area: the API. Its README lists the endpoints
  README.md              ← what the project is, and the quick start
  CLAUDE.md, AGENTS.md   ← rules the AI helpers read automatically
```

**STARTER** files are already in the repo with a placeholder and a TODO note that names the guide section to follow. You don't create them. You replace what's inside, step by step, in [M1_FIRST_STEP.md](M1_FIRST_STEP.md).

<sub>[↑ Back to contents](#contents)</sub>

---

## 3. Run the app

In VS Code, open a terminal (**Terminal → New Terminal**, or press Ctrl + \`). Then run these steps.

### 3.1 Download the libraries

Do this the first time, and again whenever `package.json` changes.

```powershell
npm install
```

This takes a few minutes. It creates a big `node_modules` folder. Never edit or commit that folder.

### 3.2 Start the app

```powershell
npm run dev
```

This starts the **app in your web browser**, at http://localhost:8081. It uses **Luke's online API** (https://unienabler-api.onrender.com), so you don't need to run a server yourself.

**✅ Check:** open http://localhost:8081. You should see the starter app: the words *TODO: Today screen*, and **Today** and **Talk** at the bottom. Open https://unienabler-api.onrender.com/api/phrases. You should see some JSON text.

To stop everything, click the terminal and press **Ctrl + C**.

### 3.3 Open it on your phone

1. Stop `npm run dev` (Ctrl + C), then run `npm run dev:mobile`.
2. A **QR code** appears in the terminal.
3. Phone and computer must be on the **same Wi-Fi**. (Campus Wi-Fi often blocks this. Home Wi-Fi or a phone hotspot usually works.)
4. **Android:** open Expo Go → *Scan QR code*. **iPhone:** open the normal Camera app and point it at the QR code.

**✅ Check:** the app opens on your phone. When you save a file in VS Code, the phone updates by itself within a second or two.

> The app on your phone uses Luke's online API too, so phone and browser see the same API. Each phone (and each browser) keeps its **own** tasks: see [section 7](#7-get-data-from-the-api-link).

### 3.4 Common problems

| You see | Do this |
|---|---|
| `running scripts is disabled on this system` (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, answer `Y`, then reopen the terminal |
| `npm: command not found` / `'node' is not recognized` | Close and reopen the terminal. If it still fails, reinstall Node.js |
| `Port 8081 is already in use` | Another copy is still running. Close the other terminals, or press `y` to use another port |
| Phone says *"Could not connect"* | Same Wi-Fi? Try `npx expo start --tunnel` inside `apps/mobile` |
| Expo Go says the **SDK version isn't supported** | Update Expo Go from the app store. If it still fails, tell Luke |
| Something strange after pulling new code | Run `npm install`, then `npx expo start -c` (the `-c` clears Expo's cache) |

### 3.5 On a Mac: the iOS Simulator and a real iPhone

Have a MacBook? Follow **[MACBOOK_IOS_TESTING.md](MACBOOK_IOS_TESTING.md)**. It covers Expo Go in the Xcode Simulator, a development build (needed for Speak to type and reminders), and installing it on a real iPhone with VoiceOver.

<sub>[↑ Back to contents](#contents)</sub>

---

## 4. Learn how to code in React Native

Week 1 is for learning, not for building features. First read through 4.1–4.9 below; they use code from *our* app. Then do the official tutorials in 4.10 and the exercise in 4.11.

### 4.1 What React Native is, in one paragraph

You write the app in **TypeScript** (JavaScript with types). React Native turns your code into a real phone app, for both Android and iPhone, from one set of code. **Expo** is a toolkit on top of React Native. It gives you Expo Go, ready-made features (speech, notifications…) and the `npx expo` commands. So: you write **components**, and they become screens.

### 4.2 How a screen file is built

Every screen in `apps/mobile/src/screens/` follows the same shape. Here is a small but complete one, with comments:

```tsx
// 1. IMPORTS: bring in what this file uses
import React, { useState } from 'react';
import { Text, View } from 'react-native';          // building blocks from React Native
import { PrimaryButton } from '../components/UI';  // our own reusable button
import { S } from '../theme';                      // our shared styles

// 2. THE COMPONENT: a function that returns what to show.
//    Its name starts with a capital letter. `export` lets other files use it.
export function CounterScreen() {
  // 3. STATE: data that can change. When you call setCount, the screen redraws.
  const [count, setCount] = useState(0);

  // 4. WHAT TO SHOW: written in JSX, which looks like HTML
  return (
    <View style={S.card}>
      <Text accessibilityRole="header" style={S.h2}>Tapped {count} times</Text>
      <PrimaryButton title="Tap me" onPress={() => setCount(count + 1)} />
    </View>
  );
}
```

Reading the JSX:
- `<View>` is a box (like a `div`). `<Text>` shows words. **All text must be inside `<Text>`**, or the app crashes.
- `{ }` inside JSX means "run this JavaScript", e.g. `{count}` shows the number.
- `style={S.card}` applies a style. `onPress={() => ...}` is what happens on a tap.

### 4.3 The building blocks you'll use most

| Component | Use it for | Example |
|---|---|---|
| `View` | A box to group and lay out things | `<View style={S.row}>…</View>` |
| `Text` | Any words on screen | `<Text style={S.body}>Hello</Text>` |
| `Pressable` | Anything you tap, when `PrimaryButton` isn't enough | `<Pressable onPress={...}>…</Pressable>` |
| `TextInput` | A box to type into | `<TextInput value={name} onChangeText={setName} />` |
| `ScrollView` | A screen taller than the phone | wraps the whole screen's content |
| `FlatList` | Long lists (many tasks) | faster than `.map()` for 50+ items |

**Use our own components first.** They are in `src/components/UI.tsx` and already meet our accessibility rules:

| Ours | What it is |
|---|---|
| `<PrimaryButton title="Add" onPress={...} />` | The main button. `variant="outline"` or `"quiet"` gives lighter versions |
| `<Chip title="Today" selected={...} onPress={...} />` | A small toggle choice, e.g. Must / Should / Nice |
| `<SectionTitle title="..." description="..." />` | A heading with an optional line under it |
| `<InfoBanner>...</InfoBanner>` | A coloured notice box |
| `<InlineError>...</InlineError>` | A red error message that screen readers announce |

If you need something new that looks like a Figma component, add it to `UI.tsx` so it can be reused. Don't copy-paste it into every screen.

### 4.4 Styling and layout

- **Never type colours or font sizes by hand.** Use `src/theme.ts`: `C` holds the colours (`C.primary`, `C.ink`, `C.danger`…), and `S` holds ready-made styles (`S.h1`, `S.body`, `S.card`, `S.button`…). This keeps the app matching Figma.
- Combine styles with a list. The later one wins: `style={[S.card, { backgroundColor: C.primaryLight }]}`.
- Layout uses **flexbox**:
  - Things stack **top to bottom** by default.
  - `flexDirection: 'row'` puts them side by side (or use `S.row`).
  - `gap: 12` adds space between children.
  - `flex: 1` means "take the remaining space".
  - `alignItems: 'center'` / `justifyContent: 'center'` centre things.
- Sizes are plain numbers, not `px`: `padding: 16`.

### 4.5 Showing a list

Use `.map()` to turn an array into components. Each item needs a unique `key`:

```tsx
{phrases.map((phrase) => (
  <Text key={phrase.id} style={S.body}>{phrase.text}</Text>
))}
```

### 4.6 Showing something only sometimes

```tsx
{tasks.length === 0 && <Text style={S.muted}>No tasks yet. Add one above.</Text>}
{loading ? <Text>Loading…</Text> : <TaskList tasks={tasks} />}
```

`a && <X/>` means "show X only if a is true". `a ? <X/> : <Y/>` means "show X if a is true, otherwise Y".

### 4.7 Typing into a box (a form)

```tsx
const [name, setName] = useState('');

<Text style={S.label}>Task name</Text>
<TextInput
  style={S.field}
  value={name}
  onChangeText={setName}
  accessibilityLabel="Task name"
  placeholder="e.g. Read week 3 notes"
/>
<PrimaryButton title="Add task" onPress={() => { /* save it, then */ setName(''); }} disabled={name.trim() === ''} />
```

The input's text lives in state (`name`). Every key press calls `setName`. Clearing the state clears the box.

### 4.8 Passing data into a component (props)

Props are a component's inputs. With TypeScript you also say what *type* each prop is:

```tsx
type TaskRowProps = { name: string; done: boolean; onToggle: () => void };

function TaskRow({ name, done, onToggle }: TaskRowProps) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked: done }}
      accessibilityLabel={name} style={[S.row, { minHeight: 48 }]}>
      <Text style={[S.body, done && { textDecorationLine: 'line-through' }]}>{name}</Text>
    </Pressable>
  );
}

// using it:
<TaskRow name="Read notes" done={false} onToggle={() => markDone('t1')} />
```

If you pass the wrong type, VS Code underlines it in red **before** you run the app. Read those red lines, because they save a lot of time.

### 4.9 Accessibility: required on every screen

UniEnabler is for disabled students, so these are not optional:

| Rule | How |
|---|---|
| Every tappable thing says what it is | `accessibilityRole="button"` (or `"checkbox"`, `"link"`, `"header"` for titles) |
| Every tappable thing has a name a screen reader can read | `accessibilityLabel="Add task"`. Required when the button shows only an icon |
| Big enough to tap | at least **48** tall (`minHeight: 48`). `S.button` already does this |
| Selected or done state is announced | `accessibilityState={{ selected: true }}` or `{{ checked: true }}` |
| Errors are announced | `<InlineError>` or `accessibilityRole="alert"` |
| Big text still works | don't fix heights on text boxes; test with the phone's largest font size |
| Icons and emoji that are only decoration | `aria-hidden` so screen readers skip them |

Test it: turn on **TalkBack** (Android: Settings → Accessibility) or **VoiceOver** (iPhone: Settings → Accessibility). Then try your screen without looking.

### 4.10 Official tutorials

Do these after 4.1–4.9.

1. **Expo tutorial, "Create your first app":** https://docs.expo.dev/tutorial/introduction/ (~3 hours, do all of it)
2. **React Native basics:** https://reactnative.dev/docs/getting-started (Core Components, Props, State, Style, Handling Text Input, Using a ScrollView, Using List Views)
3. **Getting data from the internet:** https://reactnative.dev/docs/network
4. **Accessibility:** https://reactnative.dev/docs/accessibility
5. **TypeScript in 5 minutes** (just the basics): https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html
6. **Text-to-speech:** https://docs.expo.dev/versions/latest/sdk/speech/

### 4.11 Your first real task: make a phrase card speak

Pair with Luke on this over screen-share. It's the "Speak" button on the Talk screen: the **third phone** in this picture.

![Show or speak a phrase: three phone screens. 1, Choose a phrase. 2, Add a personal phrase. 3, Speak or flip the screen.](design/screens/mvp/01-talk-show-or-speak-a-phrase.png)

🔗 **[Open in Figma: 03 · Show or speak a phrase](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-26)**

1. Make a branch (see [section 6](#6-save-and-share-your-work)): `git checkout -b app/speak-phrase`
2. Add the speech library. **For Expo libraries, always use `npx expo install`, not `npm install`**, because it picks the version that matches our Expo SDK:
   ```powershell
   cd apps/mobile
   npx expo install expo-speech
   cd ../..
   ```
3. Open `apps/mobile/src/screens/TalkScreen.tsx` (a starter file). **Delete everything in it**, and paste:
   ```tsx
   import React from 'react';
   import { ScrollView, Text } from 'react-native';
   import * as Speech from 'expo-speech';
   import { PrimaryButton } from '../components/UI';
   import { S } from '../theme';

   // Practice: one phrase, and a button that says it out loud.
   const PHRASE = 'I need assistance.';

   export function TalkScreen() {
     return (
       <ScrollView contentContainerStyle={S.scroll}>
         <Text accessibilityRole="header" style={S.h1}>Talk</Text>
         <Text style={S.bigMessage}>{PHRASE}</Text>
         <PrimaryButton title="Speak" onPress={() => Speech.speak(PHRASE)} />
       </ScrollView>
     );
   }
   ```
4. Read it line by line:
   - `import * as Speech from 'expo-speech'` brings in the speech library.
   - `PHRASE` is the sentence. Try changing it.
   - `onPress={() => Speech.speak(PHRASE)}` means: when the button is pressed, say the phrase out loud.
5. Save. The app reloads by itself.
6. Run `npm run dev:mobile`, open it on your phone, tap **Talk** at the bottom, and press **Speak**. Turn the phone's sound up.
7. Run `npm run typecheck`, then commit and open a pull request ([section 6](#6-save-and-share-your-work)).

What you just practised: installing and importing a library, a component (`PrimaryButton`), a prop (`onPress`), using the theme (`S`), and the full Git flow.

### 4.12 How to work on any new screen

1. **Look at the Figma frame** marked *Ready for dev*. Write down the parts: heading, list, button, empty message, error message. The step-by-step design guide is in [startingkit/design/README.md](design/README.md).
2. **Find the closest existing screen** in `src/screens/` and copy its structure.
3. **Build it with fake data first**, e.g. `const tasks = [{ id: '1', name: 'Test' }]`, until it looks right.
4. **Then connect the real data** from the API ([section 7](#7-get-data-from-the-api-link)).
5. **Add the three states:** loading, error, empty.
6. **Do the accessibility checks** (4.9), then open a PR.

### 4.13 Finding and fixing errors

- **Red underline in VS Code:** hover over it to read the message. It's usually a typo, a missing import, or a wrong type.
- **Red screen in the app:** read the **first line** and the file and line number it names. Go there.
- **See what a value is:** add `console.log('tasks are', tasks)`. The output appears in the terminal running Expo (or in the browser console for the web version). Delete it when you're done.
- **Shake the phone** (or press `m` in the Expo terminal) to open the developer menu. *Reload* restarts the app.
- `npm run typecheck` checks the whole app for type errors at once.
- Still stuck? Paste the error **and** the code around it into Claude or Codex ([section 5](#5-use-an-ai-helper-claude-code-or-codex)).

### 4.14 Cheat sheet

| I want to… | Write |
|---|---|
| Show text | `<Text style={S.body}>Hi</Text>` |
| A button | `<PrimaryButton title="Save" onPress={save} />` |
| Remember a value | `const [x, setX] = useState(start)` |
| Change it | `setX(newValue)` (never `x = newValue`) |
| Run code when the screen opens | `useEffect(() => { load(); }, [])` |
| Show a list | `{items.map(i => <Text key={i.id}>{i.name}</Text>)}` |
| Show only if… | `{cond && <Text>…</Text>}` |
| Side by side | `<View style={S.row}>…</View>` |
| A colour | `C.primary`, `C.danger`… (from `theme.ts`) |
| Add an Expo library | `npx expo install <name>` (inside `apps/mobile`) |

<sub>[↑ Back to contents](#contents)</sub>

---

## 5. Use an AI helper (Claude Code or Codex)

AI helpers can read the project, explain code and make changes for you. **You are still responsible for what gets committed.** Read what the AI changed before you save it to Git.

The repo already includes `CLAUDE.md` (read by Claude) and `AGENTS.md` (read by Codex). These tell the AI our rules, so you don't have to repeat them.

### 5.1 Option A: Claude Code
- **Easiest:** install the **Claude desktop app** (https://claude.ai/download), sign in, open the **Code** tab, and choose your `C:\dev\unienabler` folder.
- **Or in the terminal:** follow https://docs.claude.com/en/docs/claude-code/setup. Then, inside the project folder, run `claude`.

### 5.2 Option B: Codex (OpenAI)
- Follow https://developers.openai.com/codex. Install it, then run `codex` inside the project folder.

### 5.3 How to ask well
Be specific, name the file, and ask for small steps. Good examples:

- *"Explain what `apps/mobile/src/api.ts` does, line by line, for a React Native beginner."*
- *"In `TalkScreen.tsx`, make each phrase card speak its text with expo-speech when pressed. Keep the accessibility labels. Explain each change."*
- *"I get this error when I run `npm run dev:mobile`: [paste the error]. What does it mean, and how do I fix it?"*
- *"Does this screen match these rules: every button has accessibilityRole and accessibilityLabel, and is at least 48 tall? List what's missing."*

Avoid:
- ❌ "Build the whole Tasks feature." (Too big. You won't understand the result.)
- ❌ Pasting passwords, API keys or personal data into the chat.
- ❌ Letting it change `API.md`, `deviceId.ts` or `scheduler.ts`. That's Luke's area. Ask him instead.
- ❌ Letting it `git push` or merge for you while you're learning.

**Rule of thumb:** if you can't explain a change in your own words, ask the AI to explain it before you commit it.

<sub>[↑ Back to contents](#contents)</sub>

---

## 6. Save and share your work

`main` must always work. You never work on `main` directly. For every piece of work you go round the same circle:

```
 6.1 get Luke's latest code ─▶ make a branch ─▶ 6.2 code + commit ─▶ 6.3 push to your fork
        ▲                                                                   │
        │                                                                   ▼
 6.6 clean up ◀── Luke merges ◀── 6.4 fix what Luke asks ◀── 6.3 open a pull request to Luke's repo
```

### 6.1 Every time you start a new piece of work

First, make your computer **and** your fork match Luke's latest code. Then make a new branch.

```powershell
git checkout main
git pull upstream main
git push origin main
npm install
git checkout -b app/talk-screen
```

| Line | What it does |
|---|---|
| `git checkout main` | go to your `main` |
| `git pull upstream main` | download Luke's newest `main` (from **upstream**) |
| `git push origin main` | update your fork's `main` on GitHub too (**origin**) |
| `npm install` | add any new libraries Luke added |
| `git checkout -b app/talk-screen` | make **your own branch** for this piece of work. Name it `app/<what-you-are-doing>` |

**✅ Check:** `git status` says `On branch app/talk-screen`.

> You can also update your fork on the GitHub website: on your fork's page, click **Sync fork** → **Update branch**. Then run `git pull origin main` on your computer. Either way is fine.

### 6.2 While working: save often

```powershell
git status
git add apps/mobile
git commit -m "Talk: phrase cards speak when tapped"
```

`git status` shows what changed. `git add` picks what to save. `git commit` saves it with a short message. Commit every time something small works. It's like pressing "save" in a game.

### 6.3 When it's ready for review: push and open a pull request

**Step A: check your work.** Go through this list. Everything must be true:

- [ ] `npm run typecheck` shows no errors
- [ ] The screen matches its Figma frame
- [ ] Every button has `accessibilityRole` + `accessibilityLabel`, and is at least 48 tall
- [ ] It still works with the phone's **largest** text size
- [ ] When the API can't be reached, it shows a plain message, not a crash

**Step B: push your branch to your fork.**

```powershell
git push -u origin app/talk-screen
```

This uploads your branch to **your fork** (`origin`). You only need `-u origin app/talk-screen` the first time. After that, plain `git push` is enough.

**Step C: open the pull request on GitHub.**

1. Open **your fork**: `https://github.com/YOUR-NAME/UniEnabler`.
2. You'll see a yellow banner: **app/talk-screen had recent pushes**. Click the green **Compare & pull request** button.
   *(No banner? Click the **Pull requests** tab, then **New pull request**, then pick your branch in the **compare** box.)*
3. **Check the 4 boxes at the top.** This is the most important step. They must say:

   ```
   base repository: lukelouyu/UniEnabler   base: main   ←   head repository: YOUR-NAME/UniEnabler   compare: app/talk-screen
   ```

   - The **left** side (base) is **where your changes go**: Luke's repo, `main`.
   - The **right** side (head) is **where they come from**: your fork, your branch.
   - If **base repository** shows your own fork, click it and choose `lukelouyu/UniEnabler`.
4. Look for a green **✓ Able to merge**. If it says **Can't automatically merge**, still create the PR, then follow [section 6.5](#65-if-github-says-this-branch-has-conflicts).
5. **Title:** short and clear, e.g. `M2: Talk screen – phrase cards speak when tapped`.
6. **Description:** copy this and fill it in:

   ```markdown
   ## What I built
   - 

   ## Screenshots
   (drag your phone screenshot and the Figma picture in here)

   ## Checks
   - [x] npm run typecheck has no errors
   - [x] matches the Figma frame
   - [x] buttons have labels and are 48+ tall
   - [x] works with the largest text size

   ## Questions for Luke
   - 
   ```

   To add a picture, drag the file from your computer into the description box.
7. Leave **Allow edits by maintainers** ticked. Then Luke can fix small things for you.
8. Click the green **Create pull request** button.
   *(Not ready, but want Luke to have a look? Click the ▾ arrow and choose **Create draft pull request** instead.)*
9. Move the card on the board to **Review**, and message Luke the PR link.

**✅ Check:** your pull request is listed at https://github.com/lukelouyu/UniEnabler/pulls, with your name on it.

> In VS Code you can also commit and push with buttons: the **Source Control** icon on the left (the branch symbol). But open the pull request on the GitHub website, so you can check the 4 boxes.

### 6.4 When Luke asks for changes

Luke writes comments on your pull request. **Don't open a new pull request.** Fix it on the **same branch**:

```powershell
git status
git add apps/mobile
git commit -m "Talk: bigger Speak button, as asked in review"
git push
```

Your pull request updates **by itself**. Then, on GitHub, reply **Done** to each comment and click **Resolve conversation**.

### 6.5 If GitHub says "This branch has conflicts"

This means Luke's `main` changed the **same lines** as you did. Bring his new code into your branch:

```powershell
git checkout main
git pull upstream main
git push origin main
git checkout app/talk-screen
git merge main
```

If Git says `CONFLICT`, open the files it names in VS Code. Each conflict shows **Current Change** (yours) and **Incoming Change** (Luke's), with buttons above them: **Accept Current**, **Accept Incoming** or **Accept Both**. Pick the right one, check that the code still makes sense, and save. Then:

```powershell
git add .
git commit -m "Merge the latest main"
git push
```

Not sure which one to keep? **Ask Luke. Don't guess.**

### 6.6 After Luke merges it: clean up

When the pull request says **Merged** (purple), your work is in Luke's repo. 🎉

1. On the pull request page, click **Delete branch**. This deletes it from your fork only.
2. On your computer:

```powershell
git checkout main
git pull upstream main
git push origin main
git branch -d app/talk-screen
```

Now start the next piece of work with [section 6.1](#61-every-time-you-start-a-new-piece-of-work).

<sub>[↑ Back to contents](#contents)</sub>

---

## 7. Get data from the API link

Luke runs the API (the server). You only need two things: **the base link**, https://unienabler-api.onrender.com, and **the list of endpoints**, in [`API.md`](../API.md). You can also try every endpoint at https://unienabler-api.onrender.com/api/docs.

### 7.1 Look at the data in your browser first

Paste the link plus an endpoint into your browser, for example:

```
https://unienabler-api.onrender.com/api/phrases
```

You'll see JSON. This is exactly what your code will receive. If the browser can't load it, your app can't either. Message Luke.

### 7.2 Tell the app to use that link

The app **already uses** https://unienabler-api.onrender.com, so usually you don't need to do anything here. Only if Luke asks you to use a different API: the app reads the link from a setting called `EXPO_PUBLIC_API_URL`.

1. In `apps/mobile/`, create a file named **`.env.local`** (copy `.env.example` and rename the copy).
2. Put one line in it, with **no** `/` at the end:
   ```
   EXPO_PUBLIC_API_URL=https://<the other link Luke sends>
   ```
3. Restart Expo **with a cache clear**, so it picks up the change:
   ```powershell
   cd apps/mobile
   npx expo start -c
   ```

`.env.local` is ignored by Git on purpose, so each person can point at a different API. **Don't commit it.**

If you don't create the file, the app uses https://unienabler-api.onrender.com.

**Each phone has its own tasks.** On first launch the app makes a random **device ID** and `api.ts` sends it with every request, so the API knows which phone is asking. A task you add in the browser won't show on your phone, and the other way round. That's expected.

**✅ Check:** the phrase cards come from Luke's server. If he changes a phrase, it changes in your app after a refresh.

### 7.3 How the code fetches data

All network calls live in **`apps/mobile/src/api.ts`**. Screens never call `fetch` themselves. They call the functions in `api.ts`, like `api.phrases()`. This keeps the link, timeouts and error handling in one place.

**Using an existing endpoint in a screen:**

```tsx
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../api';
import type { Phrase } from '../types';

export function PhraseList() {
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.phrases()
      .then(data => setPhrases(data.items))
      .catch(() => setError("Can't reach UniEnabler. Check your connection and try again."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Text>Loading…</Text>;
  if (error) return <Text accessibilityRole="alert">{error}</Text>;
  return (
    <View>
      {phrases.map(p => <Text key={p.id}>{p.text}</Text>)}
    </View>
  );
}
```

This shows the three states every screen needs: **loading**, **error** (in plain words) and **data**.

**Adding a new endpoint** (when Luke adds one to `API.md`):

1. Add its data shape to `apps/mobile/src/types.ts`. Copy the field names exactly from `API.md`.
2. Add one line to the `api` object in `api.ts`, following the others. For example:
   ```ts
   tasks: () => request<{ items: Task[] }>('/api/tasks'),
   ```
3. Use it in your screen like the example above.

### 7.4 If the data doesn't show

| Symptom | Likely cause |
|---|---|
| Works in the browser, not in the app | Expo didn't restart after you edited `.env.local`. Run `npx expo start -c` |
| "Could not connect…" | Typo in the link, a `/` at the end, or `http` instead of `https`. Or the server is asleep: free hosting sleeps after inactivity, so open the link in your browser and wait 30 seconds |
| Fields are `undefined` | The field name in your code doesn't match the JSON. Compare with what the browser shows |
| A red error screen in the app | Read the **first** line of the error. Paste it into Claude or Codex, along with the file it names |

### 7.5 Saving: always on Luke's server, never on the phone

**The rule:** everything a student saves is stored on **Luke's server (the backend)**, through the API. It is **never** saved on the phone. That means tasks, marking a task done, deleting, and the plan from **Use this plan**.

So in the app:
- ❌ **Don't** use `AsyncStorage`, files or a database on the phone to keep the student's data.
- ✅ **Do** send it to the API with a function from `api.ts`, and show what the server sends back.
- The phone only remembers what's **on screen right now** (in `useState`). When the app closes, that's gone, and the next time it loads it again from the API. That's normal.

**Who does what:**

| Luke (backend) | You (app) |
|---|---|
| Builds the endpoints that save data, e.g. `POST /api/activities`, and lists them in `API.md` | Builds the screens, and calls the `api.ts` functions |
| Decides what each endpoint needs and sends back | Copies the field names exactly from `API.md` into `types.ts` |
| Tells you when an endpoint is ready | Shows **loading**, **error** and **saved** states |

**You can start before Luke's part is ready.** Build every screen in two stages:

**Stage 1: no saving (start here).** Use fake data and keep changes in `useState` only. A new task appears in the list, and it disappears when you reload the app. That's expected. Mark every place that will save later with a `// TODO(API)` comment, so you can find them again (Ctrl + Shift + F, search `TODO(API)`).

```tsx
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

// Stage 1: NO saving yet. The list lives only in the screen's memory.
type DraftTask = { id: string; name: string };

export function AddTaskBox() {
  const [tasks, setTasks] = useState<DraftTask[]>([]);
  const [name, setName] = useState('');

  function add() {
    // TODO(API): save with api.createActivity when Luke says POST /api/activities is ready.
    setTasks([...tasks, { id: String(Date.now()), name: name.trim() }]);
    setName('');
  }

  return (
    <View>
      <TextInput value={name} onChangeText={setName} placeholder="Task name" accessibilityLabel="Task name" />
      <Pressable onPress={add} disabled={name.trim() === ''} accessibilityRole="button" accessibilityLabel="Add task" style={{ minHeight: 48 }}>
        <Text>Add task</Text>
      </Pressable>
      {tasks.map((t) => <Text key={t.id}>{t.name}</Text>)}
    </View>
  );
}
```

**Stage 2: save on the server (when Luke says the endpoint is ready).**
1. Check the endpoint is in `API.md`, and that `api.ts` has a function for it (here `api.createActivity`). If it doesn't, add one ([section 7.3](#73-how-the-code-fetches-data)).
2. In your screen, replace the `TODO(API)` line with the API call.
3. Show what the **server** sends back (`item`), not what you typed. Then the screen always matches what's really saved.
4. Add the **saving** and **error** states. If saving fails, **keep what the student typed** and say so in plain words, so they can try again.

```tsx
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../api';
import type { Activity } from '../types';

// Stage 2: saved on Luke's server through the API.
export function AddTaskBox() {
  const [tasks, setTasks] = useState<Activity[]>([]);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add() {
    setSaving(true);
    setError(null);
    try {
      const today = new Date().toLocaleDateString('en-CA'); // e.g. "2026-12-15"
      const { item } = await api.createActivity({
        name: name.trim(), date: today, startTime: '09:00', endTime: '10:00',
        demand: 'MEDIUM', importance: null, urgency: null, commitment: null
      });
      setTasks([...tasks, item]); // show what the SERVER saved
      setName('');                // only empty the box when saving worked
    } catch {
      setError("Couldn't save your task. It's still in the box. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View>
      <TextInput value={name} onChangeText={setName} placeholder="Task name" accessibilityLabel="Task name" />
      <Pressable onPress={add} disabled={name.trim() === '' || saving} accessibilityRole="button" accessibilityLabel="Add task" style={{ minHeight: 48 }}>
        <Text>{saving ? 'Saving…' : 'Add task'}</Text>
      </Pressable>
      {error && <Text accessibilityRole="alert">{error}</Text>}
      {tasks.map((t) => <Text key={t.id}>{t.name}</Text>)}
    </View>
  );
}
```

Which fields a quick-add sends (here a default time and "no ratings yet") is **Luke's decision**. Ask him, and follow `API.md`.

**✅ Check:** with `npm run dev` running, add a task, then **reload the app** (press `r` in the Expo terminal). The task is still there, because it came back from the server. Then turn off your Wi-Fi and try to add one: you see the plain error message, and your text is still in the box.

> **Talk is different.** Phrases are only **read** from the API (M4). Chat messages (M5) are **not saved anywhere**: they stay on screen until the student clears the chat.

<sub>[↑ Back to contents](#contents)</sub>

---

## 8. Who to ask

| Question about… | Ask |
|---|---|
| What a screen should look like or say | Luke (Figma) |
| What data an endpoint returns, or a missing field | Luke (API) |
| How to build something in React Native | Claude or Codex first, then Luke |
| Anything stuck for 30+ minutes | Luke, straight away, with a screenshot |

Weekly rhythm: **Monday** plan (30 min) · **daily** chat message: *done · next · stuck* · **Thursday** demo on a real phone.

<sub>[↑ Back to contents](#contents)</sub>
