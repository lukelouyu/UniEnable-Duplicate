# Commit plan for the current working tree (step 5)

Written 17 Dec 2026, and **carried out the same evening, when the owner said go** (no push). Each
commit was built in a scratch worktree, holding only that commit's changes, and passed
typecheck, `npm test` and lint on its own. Where they differ from the plan below:

- **The backend (B1) is not committed.** It is Luke's repo. He reviews, commits and deploys it.
- **`API.md` is not committed.** The Idempotency-Key section waits for Luke's OK. It is still a
  working-tree change.
- **`AppHeader.tsx` and tests T-HDR-03/04 are left out.** Another session changed them at
  21:10–21:12, after this plan was written (the header becomes a blue bar, for HEADER-GAP). They
  are unfinished work outside this plan, and they stay uncommitted for that session or the owner.
- **DEF-002 also has Chat's `Keyboard.dismiss` on Back**, because its test is labelled DEF-002.
  OBS-03 holds the rest of the Chat keyboard change. No fallback "Keyboard" commit was needed.

## Rules

- **One change per commit.** No commit mixes a feature with QA artifacts.
- **Every commit stands on its own.** Before each one, run `npm run typecheck`, `npm test` and
  `npm run lint` in `apps/mobile` with **only that commit's changes applied**: stash the rest, or
  build the commits in a scratch worktree. A commit that fails on its own gets fixed before the
  next one is made.
- **Branches:** the app work goes on `feature/home-screen`, the current branch. The backend is on
  `main`, so its change needs a branch of its own, for example `fix/idempotency-key`.

## Commits that can be made whole, file by file

### Backend repo (`unienabler-backend`): Luke reviews, commits and deploys

| # | Commit | Files |
|---|---|---|
| B1 | `POST /api/activities`: honour `Idempotency-Key` (DEF-004) | `core/api.py`, `core/models.py`, `core/migrations/0005_activity_idempotency_key.py`, `tests/test_idempotency.py` |

The backend working tree holds nothing else. Luke must deploy B1 **before** the app's commit 3
ships. The public server ignores the header today (`docs/qa/2026-12-17-acceptance-evidence.md`).

### App repo, in this order (each depends on the ones before it)

| # | Commit | Files | Depends on |
|---|---|---|---|
| 1 | **DEF-001:** identify the phone on Expo Go Android, using expo-crypto bytes when Web Crypto is missing | `src/services/deviceIdentity.ts`, `src/services/appDeviceIdentity.ts`, `tests/services/deviceIdentity.test.ts`, `tests/services/appDeviceIdentity.test.ts`, `apps/mobile/package.json` (**only** the `expo-crypto` dependency line), `package-lock.json` | — |
| 2 | **DEF-003:** campus (SGT) date and time, whatever the phone's time zone | `src/dates.ts`, `tests/logic/dates.test.ts`, the comment change in `src/screens/TodayScreen.tsx`, and the **DEF-003 hunks** of `src/screens/TodayFlow.tsx` (see below) | — |
| 3 | **App idempotency:** send a fresh `Idempotency-Key` with every new task (DEF-004), plus `API.md` | `src/api.ts`, `tests/api/apiClient.test.ts`, `API.md` | 1 (`appGenerateDeviceId`), and B1 deployed before it ships |
| 4 | **Home screen**, the new landing screen | the new files `HomeScreen.tsx`, `UnavailableScreen.tsx`, `HomeTile.tsx`, `Logo.tsx`, `UpNextCard.tsx`, `upNext.ts`, `visual/homeReference.tsx` and their tests (`HomeScreen`, `AppHome`, `HomeTile`, `UpNextCard`, `upNext`); `App.tsx`, `index.ts`, `src/auth/screenAccess.ts`, `src/theme.ts`, `src/screens/TalkFlow.tsx`, the **Home hunks** of `TabBar.tsx`, `ChatScreen.tsx` and `TodayFlow.tsx`; the tests `App`, `AppAuth`, `screenAccess`, `TabBar`, `a11yAudit`, `journeys` and `TodayFlow` (Home parts); the docs `startingkit/WORKFLOW.md`, `docs/DEVELOPMENT_PROGRESS.md`, `docs/superpowers/specs/2026-12-17-home-screen-design.md` and `docs/superpowers/plans/2026-12-17-home-screen.md` | 2 (`toIsoDate` in `App.tsx`) |
| 5 | **DEF-002:** hide the tab bar while the keyboard is open | the **keyboard hunks** of `src/components/TabBar.tsx` and its tests | 4 (the tab bar it edits) |
| 6 | **OBS-03:** keep Chat's Send reachable above the keyboard, and scroll to the newest message | the **keyboard hunks** of `src/screens/ChatScreen.tsx` and `tests/screens/ChatScreen.test.tsx` | 4 |
| 7 | **Acceptance suite** against a private Django (test tooling, not QA results) | `apps/mobile/acceptance/**`, and the `test:acceptance` script line in `apps/mobile/package.json` | 3 (its DP11 check needs the key) |
| 8 | **Release docs:** inventory, auth decision, release criteria, spec | `docs/REAL_BACKEND_INVENTORY.md`, `docs/AUTH_DECISION.md`, `docs/RELEASE_CRITERIA.md`, `docs/REAL_USER_E2E.md`, `docs/COMMIT_PLAN.md` | — |
| 9 | **QA reports** (no screenshots) | `docs/qa/**` that `.gitignore` does not exclude (56 files, about 318 KB, including the 03-16 to 12-17 reports, the `tools/*.py` scripts, small `.txt`/`.json` results and `EVIDENCE_MANIFEST.md`), and `docs/superpowers/evidence/2026-12-17-home/03-box-and-colour-check.txt` | — |
| 10 | **`.gitignore`:** ignore `.claude/` and the QA screenshots and UI dumps | `.gitignore` | should go **first** in practice, so nothing large can be staged by accident |

**Note on commit 3:** `API.md` was changed in this working tree. The repo rule is that `API.md`
changes need Luke's explicit OK. He has to approve that hunk (the `Idempotency-Key` section)
before commit 3.

## Files that hold two changes (hunk splits needed)

These four files have to be split by hunk. Because `git add -p` is interactive, it can't be used
here. The plan is to write one patch file per commit and apply it with `git apply --cached`, then
check each result by running the three commands on a tree that has only that commit's changes.

| File | Change A | Change B |
|---|---|---|
| `src/components/TabBar.tsx` (+ `TabBar.test.tsx`) | Home: three tabs, Figma widths, icons, hyphenation | DEF-002: `Keyboard` listeners and `if (typing) return null` |
| `src/screens/ChatScreen.tsx` (+ test) | Home: the `note` prop and `InfoBanner` | OBS-03: `KeyboardAvoidingView`, the composer moved out of the scroll view, scroll to the newest message, `Keyboard.dismiss` on Back |
| `src/screens/TodayFlow.tsx` (+ test) | Home: `initialTask` / `fromHome` / `onExit` | DEF-003: `campusDay` state and the midnight or app-resume refresh |
| `apps/mobile/package.json` | `expo-crypto` (commit 1) | `test:acceptance` (commit 7) |

**Risk:** in `TabBar.tsx` and `ChatScreen.tsx` the two changes sit in the **same JSX block**.
If a clean split doesn't pass the tests on its own, the fallback is to merge **5 + 6 + the Home
keyboard parts into one "Keyboard" commit** that comes after commit 4. That commit still holds
no QA artifacts, but it does break the one-change-per-commit rule. **The owner must approve
this fallback** before it is used.

## Left out of git

- **`.claude/`** is git-ignored. It holds `launch.json` (local only) and the skill
  `skills/unienable-e2e-test-governance/SKILL.md`. If the team wants to share that skill,
  remove the `.claude/` line and commit `.claude/skills/` **as a commit of its own**.
- **QA raw evidence:** 439 files, 44.6 MB of `*.png`, `*.xml` and `*.log` under `docs/qa` and
  `docs/superpowers/evidence`. They are listed with sizes and SHA-256 hashes in
  `docs/qa/EVIDENCE_MANIFEST.md`. They are **copied** to the sibling folder
  `UniEnable App/UniEnable-QA-evidence/` (the owner's choice, 17 Dec 2026), which keeps the
  same paths and has a `SHA256SUMS` file; every copy was verified. The originals stay here,
  git-ignored. **Another process was still adding evidence to `phase-c/evidence/` during the
  copy, so redo the manifest and the copy before commit 9.**

## Already checked

- **Status:** `git status` shows `.claude/` is ignored, and `docs/qa` + `docs/superpowers`
  dropped from 449 untracked files to 56. The manual checklist is still tracked.
- **Visual fixture:** it is not in the production bundle (see `docs/REAL_BACKEND_INVENTORY.md`, "Visual fixture").
- **Secrets:** `grep -iE "password|token|secret"` over the files to be committed in `docs/qa`
  finds only synthetic test inputs for the mock sign-in (for example `qa-b@example.test`). There are no real secrets.
