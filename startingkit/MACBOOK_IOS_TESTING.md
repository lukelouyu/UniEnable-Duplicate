# Testing on a MacBook: the iOS Simulator and a real iPhone

This guide is for teammates with a Mac. It shows three ways to run UniEnable on iOS, from the quickest to the most complete:

| Way | What you need | What works |
|---|---|---|
| [A. Expo Go in the Simulator](#a-expo-go-in-the-ios-simulator) | Xcode | Most screens. **Not** Speak to type, and notifications are limited |
| [B. Development build in the Simulator](#b-development-build-in-the-ios-simulator) | Xcode, CocoaPods | Everything, including Speak to type (it uses the Mac's microphone) and reminders |
| [C. Development build on a real iPhone](#c-development-build-on-a-real-iphone) | A cable and an Apple ID (free), or the team's Apple Developer account | Everything, with VoiceOver, real lock-screen notifications and the real microphone |

Real-device results are the only ones that count for the v0.2.0 release gate (Prompt R). Use A and B while you build; use C to sign a check off.

> Commands in this guide are for the Mac's **Terminal** app (zsh), not PowerShell.

---

## 1. Set up the Mac (once)

1. **Xcode:** install it from the Mac App Store (it's large: allow an hour). Open it once and accept the licence.
2. **iOS Simulator:** in Xcode, open **Xcode → Settings → Components** and download the latest **iOS** platform.
3. **Command Line Tools:**

   ```bash
   xcode-select --install
   ```

4. **Homebrew** (a Mac app installer), if you don't have it: follow https://brew.sh.
5. **Node.js 24, Watchman and CocoaPods:**

   ```bash
   brew install node@24 watchman cocoapods
   ```

6. **The code:** clone and install as in [TEAMMATE_GUIDE.md section 2–3](TEAMMATE_GUIDE.md#2-get-the-code-fork-and-clone):

   ```bash
   npm install
   ```

7. **Feature flags:** to test a v0.2.0 feature, turn its flag on in `apps/mobile/.env.local` (see the table in the [README](../README.md#feature-flags)). For example:

   ```bash
   cd apps/mobile
   printf 'EXPO_PUBLIC_FLAG_REMINDERS=true\nEXPO_PUBLIC_FLAG_FOCUS=true\nEXPO_PUBLIC_FLAG_VOICE=true\n' >> .env.local
   ```

   After changing `.env.local`, always restart with `-c` (clears the cache).

**✅ Check:** `xcrun simctl list devices available` lists some iPhones.

---

## A. Expo Go in the iOS Simulator

The fastest way to look at a screen.

```bash
cd apps/mobile
npx expo start --go -c
```

When the QR code appears, press **`i`**. Expo installs Expo Go in the Simulator and opens the app.

- Saving a file reloads the Simulator in a second or two.
- Press **`shift + i`** to pick a different iPhone model.
- **Limits:** Expo Go has no speech recognition, so Voice conversation shows *"Listening isn't available on this phone"*. Reminder notifications may not appear. That is expected here; use B or C for those.

---

## B. Development build in the iOS Simulator

A development build is your own copy of the app with all of its native parts, so every v0.2.0 feature works.

```bash
cd apps/mobile
npx expo run:ios
```

- The first run takes 10–20 minutes: it makes an `ios/` folder, installs CocoaPods and builds with Xcode. Later runs are much faster.
- If it asks for a **bundle identifier**, type something unique, such as `com.yourname.unienable`.
- It opens the Simulator, installs **UniEnable** and starts the app server. Code changes reload as usual. Run `npx expo run:ios` again only when a **native package** is added (`package.json` gains something like `expo-…`).
- Next time, if the app is already installed, you can just run `npx expo start --dev-client -c` and press **`i`**.

> **Don't commit** the `apps/mobile/ios/` folder. It is made on each Mac and is in `.gitignore`.

### Testing the v0.2.0 features in the Simulator

| Feature | How |
|---|---|
| **Speak to type** (voiceEnabled) | Home → **Voice conversation** → **Speak to type**. Allow the microphone; speak into the Mac's mic. Check the words land in the message box and nothing is sent until **Send**. Then reset the permission (below) and tap **Don't Allow**: you should see *Microphone unavailable* and **Continue without a mic** |
| **Reminders** (remindersEnabled) | Give a one-off task a reminder a few minutes ahead. Lock the Simulator (**Device → Lock**, or ⌘L) and wait for it |
| **Focus timer** (focusEnabled) | Plan my day → **Use this plan** → **Start focus rounds** |
| **Larger text** | Simulator: **Settings → Accessibility → Display & Text Size → Larger Text**, slide to the biggest size. Or in Xcode: **Open Developer Tool → Accessibility Inspector → Settings** (the font-size slider) |
| **Screen reader labels** | VoiceOver doesn't run in the Simulator. Use **Accessibility Inspector**: point it at a button to see its label and role |

**Reset a permission** (to see the prompt again):

```bash
xcrun simctl privacy booted reset all host.exp.Exponent   # Expo Go
xcrun simctl privacy booted reset all com.yourname.unienable   # your development build
```

---

## C. Development build on a real iPhone

Two ways. Pick **C1** if you don't have the team's Apple Developer account.

### Prepare the iPhone (both ways)

1. Plug the iPhone into the Mac with a cable. Tap **Trust** on the phone.
2. Turn on **Developer Mode**: **Settings → Privacy & Security → Developer Mode → On**. The phone restarts; confirm **Turn On**.
3. Phone and Mac on the **same Wi-Fi** (campus Wi-Fi often blocks this; a phone hotspot usually works).

### C1. Free: build from your Mac with your own Apple ID

1. Make the `ios/` folder once, if you skipped B:

   ```bash
   cd apps/mobile
   npx expo prebuild --platform ios
   ```

2. Open it in Xcode:

   ```bash
   xed ios
   ```

3. In Xcode, click the project (top of the left sidebar) → the app target → **Signing & Capabilities**:
   - **Team:** pick your name (*Personal Team*). Add your Apple ID first with **Add an Account…** if needed.
   - **Bundle Identifier:** make it unique, for example `com.yourname.unienable`.
   - If signing fails because of **Push Notifications**, click the **×** on that capability. UniEnable only uses notifications set on the phone itself, which still work.
4. Build and install:

   ```bash
   npx expo run:ios --device
   ```

   Pick your iPhone from the list.
5. The first time, the iPhone says the developer isn't trusted: **Settings → General → VPN & Device Management →** your Apple ID → **Trust**.

> With a free Personal Team the app **stops opening after 7 days**. Run step 4 again to refresh it.

### C2. With the team's Apple Developer account (EAS)

Ask Luke to add you to the Expo project first.

```bash
npm install -g eas-cli
cd apps/mobile
eas login
eas device:create          # registers your iPhone: open the link on the phone and install the profile
eas build --profile development --platform ios
```

When the build finishes (about 15–30 minutes, in the cloud), open the link or QR code **on the iPhone** and install it. Then start the app server:

```bash
npx expo start --dev-client -c
```

Open the **UniEnable** app on the iPhone and pick your Mac's server (or scan the QR code with the Camera app).

### What to check on the iPhone

Record each one as PASS, FAIL or BLOCKED, with the iPhone model and iOS version.

1. **VoiceOver:** **Settings → Accessibility → VoiceOver → On** (or triple-click the side button if you set the shortcut). Swipe through Home, Talk, Plan, a task, and the focus timer. Every control says what it is; nothing is read twice.
2. **Larger text:** **Settings → Accessibility → Display & Text Size → Larger Text** at the biggest size. Nothing is cut off and every button can still be reached.
3. **Speak to type:** allow, then deny, the microphone (reset with **Settings → UniEnable → Microphone**). Check recognition accuracy in a quiet room and a noisy one.
4. **Reminders:** a reminder arrives on the **lock screen** with the app closed. With *Show task names on the lock screen* off, it says only *"Time for your task"*.
5. **Focus timer break alert:** with *Tell me when a break is over* on, lock the phone during a break; the alert arrives when it ends.
6. **Permissions denied:** with notifications and microphone both off, Home, Talk, Plan, quick add, Plan my day and completing a task all still work.

---

## Common problems on a Mac

| You see | Do this |
|---|---|
| `xcrun: error: unable to find utility "simctl"` | Open **Xcode → Settings → Locations** and pick a version under **Command Line Tools** |
| `pod install` fails | Run `brew install cocoapods`, then `cd apps/mobile/ios && pod install --repo-update`, then try again |
| *No code signing certificates are available* | Do step 3 of C1 (pick a Team) |
| *Untrusted Developer* on the iPhone | Step 5 of C1 |
| The phone can't reach the app server | Same Wi-Fi? Try `npx expo start --dev-client --tunnel` |
| A flag change doesn't show | Restart with `-c` |
| Something strange after pulling new code | `npm install`, then `npx expo run:ios` again if `package.json` changed |
