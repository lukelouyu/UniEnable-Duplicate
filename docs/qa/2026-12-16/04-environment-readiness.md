# 04 · Environment readiness

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

Checked 16 Dec 2026 on the developer's Windows 11 PC (time zone Singapore Standard Time).

| Need (from Run rules) | Found | Ready? | Effect |
|---|---|---|---|
| Node.js / npm | Node 24.14.0, npm 11.9.0 (repo needs ≥ 22.13, CI uses 24) | ✅ | Jest and Node tests run |
| Expo / React Native | Expo ~58.1, RN 0.88.2, `jest-expo` preset | ✅ | Web and Expo Go builds possible |
| Jest + Testing Library | Installed; real network blocked in `jest.setup.ts` | ✅ | |
| Native E2E tool (Maestro / Detox / Appium) | None installed or configured | ❌ | No automated on-device run |
| Android SDK, `adb`, emulator, AVDs | Not installed (`%LOCALAPPDATA%\Android\Sdk` missing; `ANDROID_HOME` unset) | ❌ | No Android emulator runs |
| Physical Android phone (TalkBack) | None connected (no `adb`) | ❌ | All Dv checks blocked on Android |
| iOS simulator / iPhone (VoiceOver) | Not possible on Windows (needs macOS + Xcode, or a physical iPhone with Expo Go) | ❌ | All iOS checks need a person with an iPhone |
| Screen readers | NVDA/Narrator only on desktop; not equivalent to TalkBack/VoiceOver | ❌ | Reader checks need phones |
| Private disposable Django | `../unienabler-backend` at `0f3d0b7`, clean tree, `.venv` with Django 5.2, SQLite, `TIME_ZONE=Asia/Singapore` | ⚠️ Possible, **not started** | Could run on `127.0.0.1` with a separate throw-away database. Needs approval (it's Luke's repo) |
| `EXPO_PUBLIC_API_URL` | **Unset.** No `apps/mobile/.env.local`. The app then falls back to the live API `https://unienabler-api.onrender.com` | ❌ **Unsafe** | Never launch the app for testing until this points at the private server. The live API must not be used |
| Clock freeze (27 Jan 2027 07:30 SGT) | Backend venv has no `freezegun`. Jest can use fake timers. Phones need a manual date change | ⚠️ | Server-side timed checks (DP13–DP21) need a clock-freezing method approved for the backend |
| Fault injection (500, 429, malformed, timeout, offline) | Jest fakes only (`fakeFetch`, `fakeServer`). Nothing for a real server | ⚠️ | A proxy in front of the private Django would be needed for on-device fault checks |
| Consenting students / partner | None. Not contacted (out of scope for an AI agent) | ❌ | First-pass student journeys cannot run |
| Test data isolation | Jest: each test builds its own fakes. Backend: would use a fresh database file per run | ✅ / ⚠️ | |

## Safety notes

- The live API has no login. Nothing in this cycle has sent a request to it: Jest blocks `fetch`, and the app was not launched.
- Do not run the backend against its existing `db.sqlite3`. Use a fresh file through `DATABASE_URL`, so the developer's data is untouched.

## What can run now, with approval

1. **Backend API checks** on a private local Django (127.0.0.1, fresh database): AC05, AC06 (server part), DP01 scores and ranges, DP02 server part, DP13–DP15, DP17–DP19, DP22. These give real persistence and readback, but only the **API half** of each check. The device half stays NOT RUN, so none can become a full PASS.
2. **Web build in the in-app browser** (pointed at the private server): layout evidence only. The spec says browser runs never prove phone behaviour.
3. **More Jest tests** for spec boundaries that aren't covered yet (e.g. AC02's four exact emails, DP02's 121 characters, DP21's UTC drift).

## What needs a person

Everything on a real phone: TalkBack and VoiceOver, maximum text size, speech, permissions, offline, relaunch, and every student session. See `11-manual-testing-checklist.md` (written after scope approval).

## Update · 16–17 Dec 2026 (with the owner's approval)

| Need | Now | Ready? |
|---|---|---|
| Private disposable Django | Running on `127.0.0.1:3001`, fresh SQLite in the scratchpad, clock frozen by file (launcher `apps/mobile/acceptance/private-api/launch_private_api.py`) | ✅ |
| `EXPO_PUBLIC_API_URL` | Set to `http://10.0.2.2:3001` for every emulator launch; server log confirms requests arrive there. Live API never used | ✅ |
| Android SDK + emulator | Installed (owner approved ~2.6 GB and Google's SDK licence). AVD `UniE_Compact_API35`, Android 15, Expo Go | ✅ (emulator only) |
| TalkBack | **Not on the emulator image** | ❌ |
| Physical Android / iPhone | None | ❌ |
| Fault injection on a real server | Network on/off only (`svc wifi/data`); no proxy for 500/429/malformed/lost response | ⚠️ |
| Device identity on Expo Go | **DEF-001**: Hermes has no `crypto`; no scoped request can be sent | ❌ blocks Plan device checks |

## Update · 17 Dec Phase C (latest)

| Need | Now | Ready? |
|---|---|---|
| Fault injection on a real server | Proxy `../2026-12-17-phase-c/tools/faultproxy.py` (port 3002) in front of private Django: delay, status, malformed, drop-after-commit, close. Owner approved | ✅ (stopped after use) |
| Device identity on Expo Go | DEF-001 fixed, clean-launch verified | ✅ |
| Fresh identities | `pm clear host.exp.exponent` (resets Expo Go settings). Second identity used through the API harness | ✅ (one phone only) |
| Clean Metro | Fresh `--clear` Metro, private API URL checked in the served bundle | ✅ |
| Real airplane mode with Expo Go | Bundle needs Metro, so Phase C cut only the API | ⚠️ |
| TalkBack, physical phones, iPhone | Still none | ❌ |
