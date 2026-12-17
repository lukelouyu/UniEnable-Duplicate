# Clean-launch retest of DEF-001, DEF-002 and DEF-003 · 17 Dec 2026

This is a retest of the three defect fixes on a clean build. It is **not** a pass of any of the 61 E2E checks. The statuses in report 05 stay as they are unless a check's full spec was met.

## Build and environment

- **Code:** `feature/home-screen` at `c9dd467` plus the uncommitted changes. Nothing committed.
- **Metro:** the old Metro was stopped. It was started with `CI=1`, which turns off file watching. Something outside this session restarted it twice. The owner stopped that, and a fresh Metro was started at 15:14 SGT host time.
  - Command: `npx expo start --port 8081 --clear`, from `apps/mobile`.
  - `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001`. `EXPO_PUBLIC_VISUAL_FIXTURE` and `CI` were unset, and there is no `.env.local`.
  - Log line: "Bundler cache is empty, rebuilding".
- **Bundle check:** `apps/mobile/index.bundle?platform=android` was 5.1 MB.
  - Metro injected `EXPO_PUBLIC_API_URL: "http://10.0.2.2:3001"`, and `EXPO_PUBLIC_VISUAL_FIXTURE` was not defined.
  - It contains `getRandomBytes` (expo-crypto), the `keyboardDidShow`/`keyboardDidHide` listeners and `campusTimestamp`.
- **Launch:** Expo Go was force-stopped, then started with `exp://10.0.2.2:8081`. Metro bundled 979 modules. **No Fast Refresh or injected JavaScript was used.**
- **Device:** emulator `UniE_Compact_API35` (Android 15, Expo Go). The app's device ID on the server is `3f0a947b-b9ff-4519-9f00-26f4514c7c0f`.
- **Server:** private Django on `127.0.0.1:3001`, with a frozen clock file. Request lines come from that server's log.

## DEF-001: device identity · retest PASS

| Step | Result | Evidence |
|---|---|---|
| Cold start Home | "Nothing else with a set time today." No identity error. `GET ?from=2027-01-27&to=2027-01-27` → 200 | `a0-cold-home` |
| Plan loads | "Nothing planned for today." | `a1-plan` |
| Save, keyboard open, one tap | One `POST /api/activities` → 201, then `GET …&order=priority` → 200. Message: "Added “CleanQA1517” for Today." | `a6`, `a7` |
| Rapid double-tap Save (two taps in sequence, keyboard closed) | **Exactly one** POST → 201, and one new row (`268894a2…`) | `a8-doubletap-after` |
| Mark done, then Reopen | One `PATCH /api/activities/268894a2-…` → 200 for each | `a11-done`, `a12-reopen` |
| Done again, then force-stop and cold relaunch | The app lists CleanQA1520 under **Done** and CleanQA1517 under to do | `a13-relaunch-plan` |
| Independent API readback | CleanQA1520 `completed: true`, CleanQA1517 `completed: false` | `a14-api-readback.json` |

Harness note: injecting two taps at the same instant (`input tap & input tap`) sent nothing. Android saw overlapping touches, not two taps, so that is not a real double-tap. The sequential double-tap above is the valid test.

## DEF-002: keyboard · retest PASS, with one observation

| Step | Font 1.0 | Font 2.0 | Evidence |
|---|---|---|---|
| Blank Send disabled | Yes | Yes | `b2-chat`, `b-fs20-0-start` |
| Tabs hidden while keyboard open | Yes | Yes | `b-fs10-1…7`, `b8`, `b9` |
| Me Send with keyboard open | Sent "MeQA1" | Sent "MeQA21" after one scroll | `b-fs10-3`, `b8-fs20-me-*` |
| Them Send with keyboard open | Sent "ThemQA2" | Sent "ThemQA22" | `b-fs10-6`, `b9-fs20-them-*` |
| Back closes keyboard, tabs return | Yes | Yes (Back reached by scrolling up first) | `b-fs10-8`, `b10-fs20-after-back` |
| History survives Back and reopen | Yes (third message also sent) | Yes | `b3-reopen`, `b11-fs20-reopen` |
| Quick add Save with keyboard open | POST 201, one tap | POST 201 after one scroll | `a4`, `a6`, `b12-fs20-qadd-*` |
| Tabs after Save | Return | Return | (dump after b12) |

**OBS-03 (new, Low, not a defect against the fix):** with the keyboard open, Send can sit behind the keyboard: at font 2.0 from the start, and at 1.0 once there are two messages. Send can always be reached by scrolling, and was each time.

- The app does not scroll the focused field and its Send button above the keyboard by itself.
- At 2.0, if a user doesn't know to scroll, they can type and switch Me/Them without sending. The unsent text stays in the field ("MeQA1ThemQA2" in `b-fs20-5`).
- This needs a decision on the design. It is not fixed here.

## DEF-003: campus date · retest PASS

The Day fixture (F, X, Y, Z from `acceptance/seeds.ts`) was seeded under the app's device ID. IDs are in `d3-ids.json`. Each was deleted by exact ID afterwards, and the API returned an empty list for 20 Jan to 3 Feb. Full log: `d3-run.log`. Screens: `d3-<zone>-<case>-{plan,home}`.

| Case | Asia/Singapore | Etc/UTC |
|---|---|---|
| Cold launch 15:59Z | Plan empty, Home has no up next. Requests `2027-01-26` | Same |
| Background → 16:00:30Z → resume | Plan shows 4 tasks. Home up next "CS2113 T5 COM1-0210 10:00 – 11:00". Requests `2027-01-27` | Same |
| Plan left open from 15:59:50Z, no touches | Rolled to 4 tasks by itself. One `GET 2027-01-27&order=priority`. Home agrees | Same |
| Cold launch 16:00:30Z | 4 tasks, Home agrees. Requests `2027-01-27` | Same |

- All 20 requests returned 200 and asked for a single campus date: 26 Jan before midnight, 27 Jan after.
- No UTC dates were sent. In the UTC zone the phone showed 15:59 and 16:00 "Jan 26", yet the requests were for 26 and 27 Jan. So there is no double conversion.
- **Restored:** phone `Wed Jan 27 07:30 +08 2027`, zone Asia/Singapore, server clock `2027-01-27T07:30:00+08:00`, font 1.0, airplane mode off.

**Not covered here (still open for DP21):**
- Harness preview of Jan 26.
- Plan Jan 27 at 09:07 SGT ("no new start before 09:07").
- Past date → 400.
- Home already open across midnight. Home was checked after tapping its tab.

## Cleanup

These synthetic activities were deleted by exact ID under device `3f0a947b…`:

- `19a6dc2e-1627-4977-87af-1393a91d38b4`
- `268894a2-fd68-4f4f-915f-75787d8924a7`
- `58b43540-1302-48e1-bb99-a0945ba6d7b8`
- The four Day IDs in `d3-ids.json`

Chat messages stay on the phone only, in memory.
