# 01 · Test inventory (Stage 1)

Date: 16 Dec 2026 · Branch `main` · Commit `c9dd467` · App code identical to the spec build `4bed30b` (`git diff 4bed30b HEAD -- apps/mobile API.md` is empty).
Working tree at start: untracked `.claude/` and `docs/REAL_USER_E2E.md` only. Both were left as they were.

## What exists

| Layer | Runner | Files | Tests | Notes |
|---|---|---|---|---|
| Planner unit (Luke's `scheduler.ts`, `quickAdd.ts`) | Node `--test` (`npm run test:plan`) | 2 | 11 | Phone-side planner copy, not the server planner |
| API client contract (`api.ts`, config, errors, validation) | Jest + fake `fetch` | 4 | 53 | IDs T-API, T-CFG, T-ERR, T-VAL |
| Services (identity, speech, auth, chat, remote services) | Jest | 11 | 89 | IDs T-ID, T-DEV, T-ESP, T-AUTH, T-MAUTH, T-RACT, T-RPH, T-RPLAN, T-FAKE, T-MOCK, T-CHATS |
| Components | Jest + Testing Library | 3 | 14 | TabBar, TaskCard, ServiceContext |
| Screens | Jest + Testing Library | 10 | 81 | Today, Today flow, Talk, Show phrase, My phrase, Chat, Sign in, Register, App shell |
| Logic | Jest | 3 | 22 | Ordering, card text, dates |
| Integration "journeys" (whole app, fake server) | Jest | 1 | 16 | T-INT-01…16, against `tests/mocks/fakeServer.ts` |
| Accessibility audit (automated) | Jest | 1 | 1 | T-A11Y-01: labels, roles, min height ≥ 48 on every MVP screen |
| Test-setup guards | Jest | 1 | 4 | Real network blocked in every test (`jest.setup.ts`) |
| Talk phrase grouping, sign-in rules | Jest | 3 | 12 | |

"Tests" counts written `it(`/`test(` cases (292 in Jest files). Jest reports 505 because `it.each` / `describe.each` tables expand into several cases.
| **Backend (separate repo `../unienabler-backend`, `0f3d0b7`)** | pytest + pytest-django | 5 | not run yet | `test_api`, `test_plan_api`, `test_planner_parity`, `test_rate_limit`, `test_task_edits` |
| Native E2E (Maestro / Detox / Appium) | none | 0 | 0 | Not installed, not configured |
| Coverage | `npm run test:coverage` (Jest, `api.ts` + `services/` only) | | | Configured; not part of `npm test` |
| CI | `.github/workflows/checks.yml`: `npm ci` then `npm run check` on Ubuntu, Node 24 | | | No device, E2E or backend job |

Fixtures: `tests/fixtures/{activities,auth,phrases,plans,taskBuilder}.ts`. Doubles: `tests/mocks/{fakeApiClient,fakeAuthService,fakeFetch,fakeServer,fakeServices,memoryStorage}.ts`.

## Baseline (read-only, before any change)

| Command | Exit | Time | Result |
|---|---|---|---|
| `npm run typecheck` | 0 | 6 s | no errors |
| `npm test` (Node planner) | 0 | | 11 passed, 0 failed, 0 skipped |
| `npm test` (Jest) | 0 | 24 s total | 37 suites, 505 passed, 0 failed, 0 skipped |
| `npm run lint` | 0 | 12 s | no findings |

Raw logs: kept outside Git, in the session scratchpad (`baseline/*.log`).

## Findings about the existing tests

1. **No test names a REAL_USER_E2E.md ID.** The spec is new (untracked). Every mapping in `03` is by behaviour, made by reading test titles.
2. **Nothing runs on a phone.** All "journeys" render React Native in Jest (Node) against an in-memory fake server. They are good component/integration tests. Under the spec's Run rules they **cannot** pass an acceptance check: no device, no screen reader, no real OS, no readback from Django.
3. **Fake server ≠ Django.** `fakeServer.ts` re-implements the API. Agreement with Django is not checked anywhere in this repo (the backend's own pytest suite is separate and was not run).
4. **A11y audit is structural only.** T-A11Y-01 checks props (label, role, `minHeight ≥ 48`). It cannot see clipping at maximum text, focus order or what TalkBack/VoiceOver reads aloud.
5. **Duplicates:** the auth behaviour is tested twice (`fakeAuthService.test.ts` and `mockAuthService.test.ts`) and the activity contract twice (`fakeServices`, `mockActivityService`). That's intended: one double for tests, one for the app. Not misleading.
6. **No flaky, skipped or obsolete tests found** in the baseline run (one run; repeated runs not done yet).
7. **Possibly misleading:** T-MOCK-06 says "6 demo tasks for today", but the app reads the API. The title already says so; no action.
