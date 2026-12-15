# 🎨 Design resources: how to turn the Figma design into the app

This folder holds everything you need to make the app **look like the Figma design**. Read this page from top to bottom the first time. After that, use it like a recipe book.

## Contents

- [1. What's in the box](#1-whats-in-the-box)
   - [1.1 The original files: Figma file and slides](#11-the-original-files-figma-file-and-slides)
- [2. The big idea (read this once)](#2-the-big-idea-read-this-once)
- [3. Open the design and learn to look](#3-open-the-design-and-learn-to-look)
   - [3.1 Get access to the Figma file](#31-get-access-to-the-figma-file)
   - [3.2 Start at the Screen index](#32-start-at-the-screen-index)
   - [3.3 How the file is organised](#33-how-the-file-is-organised)
   - [3.4 Click through it like a real app](#34-click-through-it-like-a-real-app)
   - [3.5 Look at the details of one thing](#35-look-at-the-details-of-one-thing)
   - [3.6 Ask questions in Figma](#36-ask-questions-in-figma)
- [4. Pick a screen and cut it into blocks](#4-pick-a-screen-and-cut-it-into-blocks)
- [5. Learn the translation dictionary](#5-learn-the-translation-dictionary)
- [6. One-time setup: font and icons](#6-one-time-setup-font-and-icons)
   - [6.1 Load the font when the app starts](#61-load-the-font-when-the-app-starts)
   - [6.2 Put on the Figma paint](#62-put-on-the-figma-paint)
- [7. Your colour and style box](#7-your-colour-and-style-box)
- [8. Build a block: the phrase card](#8-build-a-block-the-phrase-card)
- [9. Build a block: the bottom tab bar](#9-build-a-block-the-bottom-tab-bar)
- [10. Use the logo](#10-use-the-logo)
- [11. The spot-the-difference check](#11-the-spot-the-difference-check)
- [12. When the design doesn't say](#12-when-the-design-doesnt-say)
- [13. Asking Claude or Codex for design help](#13-asking-claude-or-codex-for-design-help)
- [14. Licences](#14-licences)
- [15. Screen gallery](#15-screen-gallery)
   - [15.1 MVP screens (build these before 10 Jan)](#151-mvp-screens-build-these-before-10-jan)
   - [15.2 After the MVP](#152-after-the-mvp)

---

## 1. What's in the box

```
design/resources/
  README.md          ← you are here
  theme.figma.ts     ← 🎨 all the colours, fonts and sizes from Figma, ready to paste into the code
  phrases.json       ← 💬 the words and emoji on every Talk card
  logo/
    logo.svg         ← the logo (the sharpest version)
    logo-512.png     ← the logo as a picture, to put inside the app
    app-icon-1024.png  ← the logo as the app's icon on the phone's home screen
  screens/
    mvp/             ← 👀 LOOK HERE FIRST: pictures of the screens we're building before 10 Jan
    later/           ← screens for after the MVP. Ignore these for now
  source/
    UniEnable-Design-v12.fig             ← 🖌️ a copy of the whole Figma design file
    UniEnable-UI-Accessibility-v12.pptx  ← 📊 the slides that walk through every screen
```

**The Figma file** (the real, full design):
https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/UniEnabler-2.0-%C2%B7-Home-explorations

👉 **New to Figma?** [Section 3](#3-open-the-design-and-learn-to-look) shows you how to get access and find your way around, step by step. Start at the **[Screen index](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-274)**: it's the map of every screen.

> 📷 **Want to see every screen?** They are all in [section 15, the screen gallery](#15-screen-gallery), with what each one shows.

> 🧠 **The golden rule:** the pictures in `screens/` are for a quick look. **Figma is the boss.** If a picture and Figma are different, do what Figma shows.

### 1.1 The original files: Figma file and slides

The `source/` folder has copies of the two original design files, version **v12 (15 Dec 2026)**.

**🖌️ `UniEnable-Design-v12.fig`: the Figma file**

Use this if the Figma link doesn't work for you yet, or to look at the design offline.

1. Go to https://www.figma.com and log in. A free account is fine.
2. On the Figma home page, **drag the `.fig` file onto the window**. Or use the **Import** button.
3. Figma makes **your own copy** and opens it.

⚠️ Your copy **doesn't update**. When Luke changes the design, the **link** shows the new version, but your copy stays old. So:
- Use the **link** whenever you can. It's always the newest.
- **Don't** design or change things in your copy. Design changes are Luke's job. If you think something should change, tell him.

**📊 `UniEnable-UI-Accessibility-v12.pptx`: the slides**

31 slides that walk through the app, one story per slide (the same pictures as the [screen gallery](#15-screen-gallery)).

- Open it with **PowerPoint**. No PowerPoint? Upload it to Google Drive and open it with **Google Slides**.
- Turn on the **speaker notes** (PowerPoint: *View → Notes*). Each slide's notes have a **link that jumps straight to that screen in Figma**. That's the quickest way to find a screen.
- Slide 2 is a contents page, and slide 31 lists the design checks that are still open.

> If Luke makes a new version (v13…), he'll replace these files. The file name tells you which version you have.

<sub>[↑ Back to contents](#contents)</sub>

---

## 2. The big idea (read this once)

A screen is like a **LEGO model**. It looks complicated, but it's just small blocks stacked together.

Your job has 3 steps, for every screen. Sections 3 to 11 teach you each one:

1. **Look** at the design and find the blocks.
2. **Build** each block in code, one at a time.
3. **Compare** your screen with the design, like a *spot the difference* game, and fix what's different.

You never build a whole screen at once. You build one block, check it, then build the next one.

<sub>[↑ Back to contents](#contents)</sub>

---

## 3. Open the design and learn to look

Do these steps once, in order. After that, you'll find your way around Figma by yourself.

### 3.1 Get access to the Figma file

1. Send Luke the **email address** you want to use for Figma.
2. Luke shares the file with you. You get an email: *"… invited you to a file"*.
3. Click **Open** in the email. If you have no Figma account, make a **free** one with the same email.
4. The file opens in your browser. You can also use the **Figma desktop app** (https://www.figma.com/downloads).

**The link to the file** (save it as a bookmark):
https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/UniEnabler-2.0-%C2%B7-Home-explorations

You have **view** access. You can look at everything, measure things and leave comments, but you can't change the design. That's on purpose: design changes are Luke's job.

> Link says "You need access"? Click **Request access**, or message Luke. Can't wait? Open the copy in `source/` ([section 1.1](#11-the-original-files-figma-file-and-slides)).

### 3.2 Start at the Screen index

🔗 **[Open the Screen index](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-274)**

The Screen index is the **map of the whole app**. It lists the 27 numbered stories (00 Welcome … 27 Help), grouped by area: Campus access, Communication, Daily planning, Activity entry, NUSMods, and Focus and rest.

**Click a story's title**, and Figma jumps to its screens. To go back, use the browser's back button or press **Shift + 1** (zoom to see everything).

### 3.3 How the file is organised

On the left you'll see the **pages**:

| Page | What's in it |
|---|---|
| **01 · UniEnable screens** | All the app screens (201 of them), in numbered **sections** like `03 · Show or speak a phrase` |
| **02 · Screen index** | The map from [section 3.2](#32-start-at-the-screen-index), plus **Additional states** ([open](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-357)): extra versions such as errors and empty lists |

Inside a section:
- Each **section** is one **story**, with its 3 main screens from left to right. They're the same 3 phones as the pictures in `screens/`.
- Under each screen there's a **Button map** frame (named like `S017 · Today · Do next · Button map`). It shows **where every button goes**. In the button map, a **blue name** opens a screen, and a **green ID** (like `S014`) follows that screen's buttons.
- Extra screens that don't fit in a story, like `Speaking 0` or `When picker · 0`, are in the same page, further along. Search for them with **Ctrl + F**.

### 3.4 Click through it like a real app

The design is also a **clickable prototype**: all 201 screens are linked, from Home and back.

1. Click a screen (for example `01 · Home`).
2. Click **▶ Present** at the top right.
3. Tap buttons as if you were a student. Press **Esc** to stop.

This is the best way to **understand how the app feels** before you build it.

### 3.5 Look at the details of one thing

1. Zoom with **Ctrl + mouse wheel**. Move around by holding **Space** and dragging.
2. **Click on anything**, like a button. On the right, Figma shows you its secrets:
   - **Fill** = its colour, e.g. `194BBD`
   - **W** and **H** = width and height, e.g. `346 × 54`
   - **Corner radius** = how round the corners are, e.g. `16`
   - **Stroke** = the outline colour and thickness
   - For text: the **font**, **size** and **weight** (Bold or Regular)
3. **Measure the space between two things:** click one thing, hold **Alt** (Option on a Mac) and point at the other thing. Red numbers show the distance.
4. A layer's **name** tells you what it is. Icons are named like `calendar-blank`, which is the Phosphor icon name you'll use in code ([section 9](#9-build-a-block-the-bottom-tab-bar)).

🎯 **Try it:** **[open section 03 · Show or speak a phrase](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-26)**, find the screen "Talk · All phrases", and click the "I need help" card. You should see: white fill, corner radius **20**, outline **1.5** in colour **CEDCF1**, size **169 × 188**.

### 3.6 Ask questions in Figma

Not sure what something should do? Ask **on the design itself**:

1. Press **C** (or click the 💬 speech-bubble icon).
2. Click on the screen where your question is.
3. Type your question, e.g. *"What happens if the task name is very long?"*, and press **Enter**.

Luke gets a notification, and the question stays next to the screen for everyone to see.

<sub>[↑ Back to contents](#contents)</sub>

---

## 4. Pick a screen and cut it into blocks

Open a picture in `screens/mvp/`, for example `01-talk-show-or-speak-a-phrase.png`. Each picture shows 3 phones, which are 3 steps of the same story:

![Show or speak a phrase: three phone screens. 1, Choose a phrase. 2, Add a personal phrase. 3, Speak or flip the screen.](screens/mvp/01-talk-show-or-speak-a-phrase.png)

🔗 **[Open in Figma: 03 · Show or speak a phrase](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-26)**

Look at the **first phone** and name the blocks from top to bottom. For the Talk screen:

```
┌─────────────────────────────┐
│ ‹ Back          [Open chat] │  ← Block A: top bar (a text button + a soft button)
│ Talk           + My phrase  │  ← Block B: title row
│ ┌──────────┐ ┌──────────┐   │
│ │  🙋      │ │   ♿     │   │  ← Block C: phrase card (the same block used 9 times!)
│ │I need    │ │Accessible│   │
│ │help      │ │entrance? │   │
│ └──────────┘ └──────────┘   │
│      ...more cards...       │
├─────────────────────────────┤
│ Today Navigate Talk Settings│  ← Block D: bottom tab bar
└─────────────────────────────┘
```

Write your block list down (on paper is fine). That's your to-do list for the screen.

💡 If the **same block appears many times** (like the phrase card), you build it **once** as a component and reuse it. Less work!

<sub>[↑ Back to contents](#contents)</sub>

---

## 5. Learn the translation dictionary

Figma and React Native use different words for the same things. This is your dictionary:

| In Figma you see… | In React Native you write… |
|---|---|
| A **Frame** (a box) | `<View>` |
| A **Text** layer | `<Text>` |
| Something you can **tap** | `<Pressable>` (or our `PrimaryButton`) |
| **Fill** `194BBD` | `backgroundColor: C.primary` |
| Text colour `10233F` | `color: C.ink` |
| **Corner radius** 16 | `borderRadius: 16` |
| **Stroke** 1.5, `CEDCF1` | `borderWidth: 1.5, borderColor: C.border` |
| **W** 346 / **H** 54 | `minHeight: 54` (leave width alone; let it stretch) |
| **Auto layout ↓** (vertical) | nothing to do. Things stack downwards by default |
| **Auto layout →** (horizontal) | `flexDirection: 'row'` |
| **Gap** between items: 12 | `gap: 12` |
| **Padding** 16 | `padding: 16` |
| **Fill container** | `flex: 1` |
| Font **Atkinson Hyperlegible Bold** | `fontFamily: F.bold` |
| Font size **20** | `fontSize: 20` |

⚠️ **Two rules for sizes:**
- Use **`minHeight`**, not `height`, for anything with text inside. Then it grows when someone uses big text.
- **Don't copy widths** like `width: 169`. Phones are different sizes. Let things stretch with `flex: 1`, or use percentages like `width: '48%'`.

<sub>[↑ Back to contents](#contents)</sub>

---

## 6. One-time setup: font and icons

You only do this once.

The design uses a special font and a set of icons. Install them once, on a new branch (`git checkout -b app/design-setup`).

In the VS Code terminal:

```powershell
cd apps/mobile
npx expo install expo-font @expo-google-fonts/atkinson-hyperlegible react-native-svg phosphor-react-native
cd ../..
```

- **Atkinson Hyperlegible** is a font designed to be easy to read for people with low vision. That's why we use it.
- **Phosphor** is the icon set used in Figma. In Figma, the icon layers have names like `calendar-blank` or `chats-circle`. Those are Phosphor icon names.

### 6.1 Load the font when the app starts

Open `apps/mobile/App.tsx`. At the top, add:

```tsx
import { useFonts, AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
```

Then, as the **first lines inside** the `App` function (before anything else), add:

```tsx
const [fontsLoaded] = useFonts({ AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_700Bold });
if (!fontsLoaded) return null; // wait a moment until the font is ready
```

### 6.2 Put on the Figma paint

1. Open `design/resources/theme.figma.ts`, select everything (Ctrl + A) and copy it (Ctrl + C).
2. Open `apps/mobile/src/theme.ts`, select everything, and paste (Ctrl + V). Save.
3. Run the app (`npm run dev`).

✅ **Check:** the app is now blue, with the new font. The old screens still work, because the new theme kept all the old names. They just look like Figma now.

Then run `npm run typecheck`, commit, and open a pull request. 🎉 That's your first design PR.

<sub>[↑ Back to contents](#contents)</sub>

---

## 7. Your colour and style box

You never type colour codes like `'#194BBD'` in a screen. You use the **names** from `theme.ts`. If the design changes one day, we change one file and the whole app updates.

**Colours (`C`)**

| Name | Colour | Use it for |
|---|---|---|
| `C.ink` | `#10233F` dark navy | normal text and titles |
| `C.muted` | `#475970` grey-blue | second lines ("Must do · Due today", times, places) |
| `C.primary` | `#194BBD` blue | main buttons, links, selected things, icons |
| `C.primaryLight` | `#E1EBFF` light blue | soft buttons ("Open chat"), selected tab and chip |
| `C.background` | `#F6F9FF` | behind everything |
| `C.paper` | `#FFFFFF` white | cards, tab bar |
| `C.border` | `#CEDCF1` | card outlines |
| `C.inputBorder` | `#687B94` | text box outlines |
| `C.success` / `C.successLight` | green | "On", "Open now" |
| `C.warning` / `C.warningLight` | brown / yellow | "Moderate", warnings |
| `C.danger` / `C.dangerLight` | red | "Loud", "Closed", errors |

**Ready-made styles (`S`)**, so you don't have to measure:

| Figma thing | Style |
|---|---|
| Screen title ("Talk", "Today's Plan"), 30 Bold | `S.h1` |
| Section title ("Do next"), 24 Bold | `S.h2` |
| Card title ("Study session"), 20 Bold | `S.h3` |
| Normal text | `S.body` |
| Grey second line | `S.muted` |
| White task card | `S.card` |
| Phrase card | `S.phraseCard` |
| Big blue button ("Optimize my plan", "Speak") | `S.button` + `S.buttonText` |
| Light blue button ("Open chat", "+ Add activity") | `S.buttonSoft` + `S.buttonSoftText` |
| Text-only button ("‹ Back", "Cancel") | `S.textButton` + `S.textButtonText` |
| Chip ("Today", "Tomorrow", "7 days") | `S.chip`, plus `S.chipSelected` when it's picked, and `S.chipText` |
| Bottom tab bar | `S.tabBar`, `S.tab`, `S.tabSelected`, `S.tabText`, `S.tabTextSelected` |
| Text box | `S.field` |
| The huge message ("I need assistance.") | `S.bigMessage` |

<sub>[↑ Back to contents](#contents)</sub>

---

## 8. Build a block: the phrase card

**1. Look.** In Figma, click the "I need help" card. It says:
white · corner 20 · outline 1.5 `CEDCF1` · 188 tall · emoji 74 big · text 20 Bold `10233F`, centred.

**2. Build.** `S.phraseCard` already has all of that. So the code is short:

```tsx
import { Pressable, Text } from 'react-native';
import { C, S } from '../theme';

type PhraseCardProps = { icon: string; label: string; text: string; onPress: () => void };

export function PhraseCard({ icon, label, text, onPress }: PhraseCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={text}                // the screen reader says the full sentence
      style={({ pressed }) => [S.phraseCard, { width: '48%', opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={{ fontSize: 56 }} aria-hidden>{icon}</Text>
      <Text style={[S.h3, { textAlign: 'center' }]}>{label}</Text>
    </Pressable>
  );
}
```

**3. Use it 9 times**, with the words from `phrases.json`:

```tsx
<View style={S.wrap}>
  {phrases.map(p => (
    <PhraseCard key={p.id} icon={p.icon} label={p.label} text={p.text} onPress={() => setSelected(p)} />
  ))}
</View>
```

(Later, the phrases come from the API. `phrases.json` shows you what they'll look like.)

**4. Compare.** Put your phone next to `screens/mvp/01-talk-show-or-speak-a-phrase.png`. Same corners? Same outline? Same text size? ✅

> The emoji: Figma draws them with *Twemoji* pictures. In the app, we just type the emoji (🙋), and the phone draws it in its own style. It looks a bit different on Android and iPhone, and that's OK.

<sub>[↑ Back to contents](#contents)</sub>

---

## 9. Build a block: the bottom tab bar

In Figma, click an icon in the tab bar. Its layer name tells you the icon:

| Figma layer name | Import this | Where |
|---|---|---|
| `calendar-blank` | `CalendarBlank` | Today tab |
| `compass` | `Compass` | Navigate tab |
| `chats-circle` | `ChatsCircle` | Talk tab |
| `gear-six` | `GearSix` | Settings tab |
| `house` | `House` | Home |
| `magnifying-glass` | `MagnifyingGlass` | "All activities" search |
| `map-pin` | `MapPin` | Find facilities |
| `clock` | `Clock` | times |
| `speaker-high` / `speaker-low` / `speaker-none` | `SpeakerHigh` / `SpeakerLow` / `SpeakerNone` | sound |
| (microphone on Home) | `Microphone` | Voice conversation |

The rule: **kebab-case → PascalCase.** Remove the dashes and start each word with a capital letter (`gear-six` → `GearSix`).

```tsx
import { CalendarBlank, ChatsCircle } from 'phosphor-react-native';
import { C, S, SIZE } from '../theme';

function Tab({ label, Icon, selected, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityLabel={label}
      accessibilityState={{ selected }} style={[S.tab, selected && S.tabSelected]}>
      <Icon size={SIZE.tabIcon} color={selected ? C.primary : C.ink} />
      <Text style={[S.tabText, selected && S.tabTextSelected]}>{label}</Text>
    </Pressable>
  );
}

// in the screen:
<View style={S.tabBar}>
  <Tab label="Today" Icon={CalendarBlank} selected={tab === 'today'} onPress={() => setTab('today')} />
  <Tab label="Talk"  Icon={ChatsCircle}   selected={tab === 'talk'}  onPress={() => setTab('talk')} />
</View>
```

<sub>[↑ Back to contents](#contents)</sub>

---

## 10. Use the logo

**Inside the app** (e.g. on an About screen, or at the top of a screen):
1. Copy `design/resources/logo/logo-512.png` to `apps/mobile/assets/logo.png`. (Make the `assets` folder if it doesn't exist.)
2. Use it in code:
   ```tsx
   <Image source={require('../../assets/logo.png')} style={{ width: 40, height: 40 }} accessibilityLabel="UniEnabler" />
   ```
   Change the number of `../` so the path is right from where your file is.

**As the app icon on the phone:**
1. Copy `logo/app-icon-1024.png` to `apps/mobile/assets/icon.png`.
2. In `apps/mobile/app.json`, inside `"expo": { ... }`, add or set: `"icon": "./assets/icon.png"`.

Don't change the logo's colours or squash it. If you need another size, ask Luke.

<sub>[↑ Back to contents](#contents)</sub>

---

## 11. The spot-the-difference check

Do this before every pull request.

Put your phone next to the Figma screen and tick these:

- [ ] Same **blocks**, in the same **order**
- [ ] Same **words**, exactly. Copy text from Figma; don't retype it. **Except:** if the [glossary](../../docs/WORKFLOW.md#9-words-to-use-glossary) says a different word (e.g. "Plan my day", not "Optimize my plan"), use the glossary word
- [ ] Same **colours**, all from `C.` names, no `#` codes in screens
- [ ] Same **roundness** and **outlines**
- [ ] **Space** looks the same (20 at the screen edges, about 12 between cards)
- [ ] Everything you can tap is **at least 48 tall**
- [ ] Every tappable thing has `accessibilityRole` and `accessibilityLabel`
- [ ] Turn on the phone's **biggest text size**. Does it still fit, without text being cut off?
- [ ] Turn on **TalkBack / VoiceOver**. Can you use the screen with your eyes closed?

Take a screenshot of your screen and put it in the pull request, next to the Figma picture.

<sub>[↑ Back to contents](#contents)</sub>

---

## 12. When the design doesn't say

Sometimes Figma doesn't show something: what happens while loading, an error, an empty list, or a long name that doesn't fit.

**Don't guess. Ask Luke.** It's a design question, not a coding question. Until he answers, use `S.muted` text like "Loading…" and keep going with the next block.

<sub>[↑ Back to contents](#contents)</sub>

---

## 13. Asking Claude or Codex for design help

Good prompts:
- *"Here is a screenshot of a Figma screen [attach `screens/mvp/04-tasks-what-to-do-next.png`]. List the blocks on the first phone from top to bottom, and which styles from `apps/mobile/src/theme.ts` each one should use."*
- *"Build only the task card block from this picture as a component called `TaskCard`, using `C` and `S` from theme.ts. No colour codes. Explain each line."*
- *"Compare my screenshot [attach] with the Figma picture [attach]. List every difference."*

<sub>[↑ Back to contents](#contents)</sub>

---

## 14. Licences

These are the things we're allowed to use.

| What | Licence | What it means for us |
|---|---|---|
| Atkinson Hyperlegible font | SIL Open Font License | Free to use in our app |
| Phosphor icons | MIT | Free to use in our app |
| Twemoji (the emoji pictures in Figma) | CC BY 4.0 | We type normal emoji in the app instead. If we ever use the Twemoji pictures, we must credit "Twemoji by Twitter, CC BY 4.0" on the About screen |
| UniEnabler logo | Ours | Only for UniEnabler |

<sub>[↑ Back to contents](#contents)</sub>

---

## 15. Screen gallery

Every screen picture we have, with what it shows and which milestone builds it. Each picture shows **3 phones**: 3 steps of the same story, left to right.

These pictures come from the presentation deck. The Figma file has even more screens (201 in total), including every in-between state. **Figma is the boss** if a picture and Figma are different.

### 15.1 MVP screens (build these before 10 Jan)

In build order. These are the same pictures as in `screens/mvp/`.

#### Figma 03 · Show or speak a phrase

*Communication.* Tap Speak to play a message aloud. For a silent exchange, flip the large text toward the other person.

Phones, left to right: **1** Choose a phrase · **2** Add a personal phrase · **3** Speak or flip the screen

**Build in:** M2, M3, M4 (phones 1 and 3; phone 2, adding your own phrase, is later)

![Show or speak a phrase: three phone screens. 1, Choose a phrase. 2, Add a personal phrase. 3, Speak or flip the screen.](screens/mvp/01-talk-show-or-speak-a-phrase.png)

🔗 **[Open in Figma: 03 · Show or speak a phrase](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-26)**

#### Figma 04 · Shared conversation

*Communication.* Choose who is replying. Ask permission before listening. The chat menu keeps Clear chat away from Back and offers Undo after clearing.

Phones, left to right: **1** Voice conversation · **2** Me (typing) · **3** Them (speaking)

**Build in:** M5 (phones 2 and 3 only; phone 1, listening with the mic, is later)

![Shared conversation: three phone screens. 1, Voice conversation. 2, Me (typing). 3, Them (speaking).](screens/mvp/02-talk-shared-conversation-me-them.png)

🔗 **[Open in Figma: 04 · Shared conversation](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-34)**

#### Figma 06 · What to do next

*Daily planning.* Each of the top three tasks includes a reason. Tap a tab or swipe to change dates. Open Add activity or Settings to import from NUSMods.

Phones, left to right: **1** Today · **2** Tomorrow · **3** Next seven days

**Build in:** M1, M6

![What to do next: three phone screens. 1, Today. 2, Tomorrow. 3, Next seven days.](screens/mvp/04-tasks-what-to-do-next.png)

🔗 **[Open in Figma: 06 · What to do next](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-50)**

#### Figma 10 · Add a task by name

*Activity entry.* A quick task needs only a name. Students can add a time window, ratings and a note.

Phones, left to right: **1** Set a due date · **2** Add optional details · **3** Review the task

**Build in:** M7 (phone 1 only; optional details are later)

![Add a task by name: three phone screens. 1, Set a due date. 2, Add optional details. 3, Review the task.](screens/mvp/05-tasks-add-a-task-by-name.png)

🔗 **[Open in Figma: 10 · Add a task by name](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-82)**

#### Figma 08 · Edit or complete a task

*Daily planning.* Students can edit a time window or mark the task complete. Reopening returns it to the list.

Phones, left to right: **1** View task details · **2** Change the duration · **3** Reopen a completed task

**Build in:** M8 (phones 1 and 3; changing the duration is later)

![Edit or complete a task: three phone screens. 1, View task details. 2, Change the duration. 3, Reopen a completed task.](screens/mvp/06-tasks-edit-or-complete.png)

🔗 **[Open in Figma: 08 · Edit or complete a task](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-66)**

#### Figma 09 · Delete a task safely

*Daily planning.* Deletion requires confirmation. If saving fails, the student can review the draft before trying again.

Phones, left to right: **1** Confirm or cancel · **2** Undo within five seconds · **3** Recover a draft

**Build in:** M9 (phones 1 and 2; Undo stays until the student leaves the screen)

![Delete a task safely: three phone screens. 1, Confirm or cancel. 2, Undo within five seconds. 3, Recover a draft.](screens/mvp/07-tasks-delete-safely.png)

🔗 **[Open in Figma: 09 · Delete a task safely](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-74)**

#### Figma 21 · Review the proposed schedule

*Focus and rest.* The example reserves peak hours for demanding work and leaves quiet time between high sensory loads.

Phones, left to right: **1** Check the energy budget · **2** See why a task comes first · **3** Adjust preferences

**Build in:** M10 (phone 2, "See why a task comes first")

![Review the proposed schedule: three phone screens. 1, Check the energy budget. 2, See why a task comes first. 3, Adjust preferences.](screens/mvp/08-plan-my-day-review-the-plan.png)

🔗 **[Open in Figma: 21 · Review the proposed schedule](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-170)**

### 15.2 After the MVP

Don't build these yet. They're here so you can see where the app is going.

#### Figma 00 · Welcome, registration and login errors

*Account access.* Log in with email, create an account or continue as a guest. Email errors appear below the form without shifting the fields.

Phones, left to right: **1** Choose how to start · **2** Log in with email · **3** Register or fix an error

![Welcome, registration and login errors: three phone screens. 1, Choose how to start. 2, Log in with email. 3, Register or fix an error.](screens/later/welcome-and-login.png)

🔗 **[Open in Figma: 00 · Welcome, registration and login errors](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=55-174)**

#### Figma 01 · Sensory map and routes

*Campus access.* Compare noise levels by icon and text. The simulated estimate for Building A drops from 67 dB at noon to 52 dB at 15:00.

Phones, left to right: **1** Route preferences · **2** Estimated noise levels · **3** Nearby facilities

![Sensory map and routes: three phone screens. 1, Route preferences. 2, Estimated noise levels. 3, Nearby facilities.](screens/later/navigate-sensory-map-and-routes.png)

🔗 **[Open in Figma: 01 · Sensory map and routes](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-10)**

#### Figma 02 · Facility details

*Campus access.* Each example identifies the floor and warns that access still needs verification.

Phones, left to right: **1** Accessible toilet · **2** Lift · **3** Quiet room

![Facility details: three phone screens. 1, Accessible toilet. 2, Lift. 3, Quiet room.](screens/later/facilities-details.png)

🔗 **[Open in Figma: 02 · Facility details](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-18)**

#### Figma 05 · Accessible alternatives

*Communication.* Screen reader users can leave spoken hints off to avoid hearing each label twice.

Phones, left to right: **1** Read audio instructions · **2** Choose spoken hints · **3** Continue without a mic

![Accessible alternatives: three phone screens. 1, Read audio instructions. 2, Choose spoken hints. 3, Continue without a mic.](screens/later/talk-accessible-alternatives.png)

🔗 **[Open in Figma: 05 · Accessible alternatives](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-42)**

#### Figma 07 · Find an activity

*Daily planning.* Search by name or venue. A wider date range can reveal tasks outside today’s plan.

Phones, left to right: **1** Search and filter · **2** Open a matching task · **3** Clear an empty search

![Find an activity: three phone screens. 1, Search and filter. 2, Open a matching task. 3, Clear an empty search.](screens/later/tasks-find-an-activity.png)

🔗 **[Open in Figma: 07 · Find an activity](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-58)**

#### Figma 11 · Schedule a fixed class

*Activity entry.* Choose a date, time and priority. Both ratings start at 3 (Moderate). Students can skip them.

Phones, left to right: **1** Choose a category · **2** Set time and priority · **3** Rate effort and sensory load

![Schedule a fixed class: three phone screens. 1, Choose a category. 2, Set time and priority. 3, Rate effort and sensory load.](screens/later/tasks-schedule-a-fixed-class.png)

🔗 **[Open in Figma: 11 · Schedule a fixed class](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-90)**

#### Figma 12 · Schedule flexible work

*Activity entry.* A 90-minute assignment can fit anywhere from 10:00 to 18:00. The rest of the window stays available.

Phones, left to right: **1** Select flexible timing · **2** Set a window and length · **3** Check the summary

![Schedule flexible work: three phone screens. 1, Select flexible timing. 2, Set a window and length. 3, Check the summary.](screens/later/tasks-schedule-flexible-work.png)

🔗 **[Open in Figma: 12 · Schedule flexible work](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-98)**

#### Figma 13 · Check dates and times

*Activity entry.* Create a missing topic in the form. Time errors identify the conflicting interval or the minutes available.

Phones, left to right: **1** Create a topic · **2** Resolve a fixed clash · **3** Correct a short window

![Check dates and times: three phone screens. 1, Create a topic. 2, Resolve a fixed clash. 3, Correct a short window.](screens/later/tasks-check-dates-and-times.png)

🔗 **[Open in Figma: 13 · Check dates and times](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-106)**

#### Figma 14 · Repeat a class across a term

*Activity entry.* The preview separates the dates to add from holidays. The student confirms the series before saving.

Phones, left to right: **1** Choose an eligible class · **2** Select teaching weeks · **3** Review skipped dates

![Repeat a class across a term: three phone screens. 1, Choose an eligible class. 2, Select teaching weeks. 3, Review skipped dates.](screens/later/tasks-repeat-a-class-across-a-term.png)

🔗 **[Open in Figma: 14 · Repeat a class across a term](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-114)**

#### Figma 15 · Manage a series

*Activity entry.* Students can change one class, that class and later dates, or the whole series.

Phones, left to right: **1** Choose an edit scope · **2** Choose a deletion scope · **3** Undo a deletion

![Manage a series: three phone screens. 1, Choose an edit scope. 2, Choose a deletion scope. 3, Undo a deletion.](screens/later/tasks-manage-a-series.png)

🔗 **[Open in Figma: 15 · Manage a series](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-122)**

#### Figma 16 · Choose how to add classes

*NUSMods.* Import is optional. A semester alone cannot identify the student’s personal class selections.

Phones, left to right: **1** Import, add or skip · **2** Choose a term and exams · **3** Paste a full share link

![Choose how to add classes: three phone screens. 1, Import, add or skip. 2, Choose a term and exams. 3, Paste a full share link.](screens/later/nusmods-choose-how-to-add-classes.png)

🔗 **[Open in Figma: 16 · Choose how to add classes](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-130)**

#### Figma 17 · Review classes and exams

*NUSMods.* The CS2113 example includes 22 classes and one exam after excluding two non-teaching dates.

Phones, left to right: **1** Check the semester · **2** Confirm the import · **3** View imported entries

![Review classes and exams: three phone screens. 1, Check the semester. 2, Confirm the import. 3, View imported entries.](screens/later/nusmods-review-classes-and-exams.png)

🔗 **[Open in Figma: 17 · Review classes and exams](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-138)**

#### Figma 18 · Update a changed timetable

*NUSMods.* Switching from tutorial group 5 to group 1 replaces ten sessions. The exam stays unchanged.

Phones, left to right: **1** Provide a new link · **2** Compare class groups · **3** Confirm replacements

![Update a changed timetable: three phone screens. 1, Provide a new link. 2, Compare class groups. 3, Confirm replacements.](screens/later/nusmods-update-a-changed-timetable.png)

🔗 **[Open in Figma: 18 · Update a changed timetable](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-146)**

#### Figma 19 · Handle import problems

*NUSMods.* The preview keeps existing entries intact until the student chooses how to resolve changes.

Phones, left to right: **1** Retry a failed request · **2** Resolve a clash · **3** Protect a personal edit

![Handle import problems: three phone screens. 1, Retry a failed request. 2, Resolve a clash. 3, Protect a personal edit.](screens/later/nusmods-handle-import-problems.png)

🔗 **[Open in Figma: 19 · Handle import problems](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-154)**

#### Figma 20 · Remove only imported entries

*NUSMods.* Students can remove classes and exams from NUSMods while keeping manually added activities.

Phones, left to right: **1** Manage imports · **2** Confirm removal · **3** Undo removal

![Remove only imported entries: three phone screens. 1, Manage imports. 2, Confirm removal. 3, Undo removal.](screens/later/nusmods-remove-imported-entries.png)

🔗 **[Open in Figma: 20 · Remove only imported entries](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-162)**

#### Figma 22 · Adjust a demanding day

*Focus and rest.* Students can keep a demanding plan or adjust it. A task that cannot fit stays available for editing.

Phones, left to right: **1** Review a full day · **2** Make room for quiet time · **3** Edit a task that will not fit

![Adjust a demanding day: three phone screens. 1, Review a full day. 2, Make room for quiet time. 3, Edit a task that will not fit.](screens/later/plan-my-day-adjust-a-busy-day.png)

🔗 **[Open in Figma: 22 · Adjust a demanding day](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-178)**

#### Figma 23 · Start a focus session

*Focus and rest.* A typical round includes 25 minutes of focus and five minutes of rest. Phone notifications are optional.

Phones, left to right: **1** Learn the method · **2** Choose reminder settings · **3** Start a focus round

![Start a focus session: three phone screens. 1, Learn the method. 2, Choose reminder settings. 3, Start a focus round.](screens/later/focus-start-a-session.png)

🔗 **[Open in Figma: 23 · Start a focus session](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-186)**

#### Figma 24 · Protect privacy during breaks

*Focus and rest.* The lock-screen concept hides task names. Actual notification delivery still needs testing on phones.

Phones, left to right: **1** Read a private alert · **2** Start or skip a break · **3** Rest for five minutes

![Protect privacy during breaks: three phone screens. 1, Read a private alert. 2, Start or skip a break. 3, Rest for five minutes.](screens/later/focus-privacy-during-breaks.png)

🔗 **[Open in Figma: 24 · Protect privacy during breaks](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-194)**

#### Figma 25 · Respond to interruptions

*Focus and rest.* If the original start time has passed, the student can request a new schedule before continuing.

Phones, left to right: **1** Use in-app reminders · **2** Resume a paused round · **3** Refresh an outdated plan

![Respond to interruptions: three phone screens. 1, Use in-app reminders. 2, Resume a paused round. 3, Refresh an outdated plan.](screens/later/focus-respond-to-interruptions.png)

🔗 **[Open in Figma: 25 · Respond to interruptions](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-202)**

#### Figma 26 · Finish a focus cycle

*Focus and rest.* After four rounds, the app offers 15 minutes of rest. The next round waits for the student to start.

Phones, left to right: **1** Finish four rounds · **2** Take a longer break · **3** Choose when to resume

![Finish a focus cycle: three phone screens. 1, Finish four rounds. 2, Take a longer break. 3, Choose when to resume.](screens/later/focus-finish-a-cycle.png)

🔗 **[Open in Figma: 26 · Finish a focus cycle](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=31-210)**

#### Figma 27 · Help and examples

*Support.* Open Help and examples to explore 11 situations, including a blocked microphone or an interrupted save. Select Add your classes in Settings to revisit setup.

Phones, left to right: **1** Open Settings · **2** Choose a situation · **3** Try the empty plan

![Help and examples: three phone screens. 1, Open Settings. 2, Choose a situation. 3, Try the empty plan.](screens/later/help-and-examples.png)

🔗 **[Open in Figma: 27 · Help and examples](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=44-2)**

#### Figma 01 · Home

*Home.* The Home screen with 4 big tiles. Not in the MVP: **the MVP opens straight on Today**.

![Home screen: four tiles (Navigate, Find facilities, Plan, Communicate), a Voice conversation button and the next activity](screens/later/home.png)

🔗 **[Open in Figma: 01 · Home](https://www.figma.com/design/H7TOp3wny83NYOjbw2dPJX/?node-id=7-2)**

<sub>[↑ Back to contents](#contents)</sub>
