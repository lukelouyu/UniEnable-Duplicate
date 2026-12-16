# M0: requirements, acceptance criteria and test design

Scope: engineering foundation only. No production UI, no live activity or planning calls from screens.

## 1. Requirements

### Functional (what the foundation does)

| ID | Requirement |
|---|---|
| M0-FR01 | Every task and plan request (GET/POST/PATCH/DELETE activities, POST plan, POST plan/adopt) carries `X-Device-Id` with the injected device ID, the same value on every request. |
| M0-FR02 | Public requests (phrases) carry no `X-Device-Id` and never ask for the identity. |
| M0-FR03 | If the device ID is unavailable or not in the API's format (`^[A-Za-z0-9-]{8,64}$`), no request is sent and the caller gets `ApiIdentityError`. |
| M0-FR04 | The API origin comes from `EXPO_PUBLIC_API_URL`, normalised (trailing slashes, scheme case) or rejected with an actionable message (path, `/api` suffix, query, fragment, credentials, non-http). Empty uses the documented default. |
| M0-FR05 | Failed requests are classified by `kind`: validation 400, not-found 404, conflict 409, payload-too-large 413, rate-limited 429 (+ bounded Retry-After), rejected other 4xx, server 5xx, timeout, network, malformed-response. The API's plain 4xx message is kept; 5xx detail is not shown. |
| M0-FR06 | Every answer is validated at runtime against the wire types; optional-omitted fields stay omitted, nullable fields keep null; invalid answers give `ApiResponseError`. |
| M0-FR07 | `DeviceIdentityService` makes, saves and reuses one ID; shares concurrent loads; fails closed on corrupt value, storage failure or missing secure random source; never rotates a saved ID. |
| M0-FR08 | Service contracts exist for Activity, Phrase, Speech, Chat, Notification, Planning and DeviceIdentity, with isolated test doubles that keep the contracts. |
| M0-FR09 | Screens can receive services through `ServiceProvider` / `useServices`; a missing provider is a clear programming error. |
| M0-FR10 | Requests use the exact method, path (no trailing slash, id URL-encoded), query (`from`, `to`, `order`) and camelCase JSON body of the backend contract. |

### Non-functional (constraints)

| ID | Requirement |
|---|---|
| M0-NFR01 | Dependencies install reproducibly from the lockfile (`npm ci`) with versions matching Expo SDK 58 / React 19.3 / RN 0.88 / TS 6.0 / Node 24. |
| M0-NFR02 | Node's test runner (`src/*.test.ts`) and Jest (`tests/**`) never pick up each other's files. |
| M0-NFR03 | Automated tests cannot reach any network; a forgotten fake fails fast. |
| M0-NFR04 | Only `src/api.ts` makes HTTP requests (enforced by lint). |
| M0-NFR05 | Typecheck (strict) and lint pass; no `any`, `@ts-ignore` or non-null assertions in new code. |
| M0-NFR06 | Existing regression tests (scheduler) still pass; pre-existing skips are reported. |
| M0-NFR07 | Backend tests run only in an isolated environment (local SQLite), never against production. |
| M0-NFR08 | No production screen added; app still bundles; no screen makes live activity calls. |
| M0-NFR09 | CI (`npm run check`) runs tests, typecheck and lint. |

Mandatory engineering constraint (not a user requirement): HTTP only in `api.ts` (AGENTS.md).

## 2. Acceptance criteria → evidence

| AC | Req | Criterion | Evidence |
|---|---|---|---|
| AC01 | NFR01 | `npm ci` exits 0 from the lockfile | DEVELOPMENT_PROGRESS §M0 commands |
| AC02 | NFR06 | Scheduler tests 8 pass, 0 fail; 3 quick-add skips are pre-existing | `npm test` output |
| AC03 | NFR02 | `test:plan` runs 11 Node tests, Jest runs only `tests/**` | `npm test` output |
| AC04 | FR01–03, FR10 | api.ts contract tests pass | `tests/api/apiClient.test.ts` T-API-01…45 |
| AC05 | FR04 | URL partitions pass | `tests/api/apiConfig.test.ts` T-CFG-* |
| AC06 | FR05 | Status/Retry-After partitions pass | `tests/api/apiErrors.test.ts` T-ERR-*, T-RA-* |
| AC07 | FR06 | Validation partitions pass | `tests/api/apiValidation.test.ts` T-VAL-* |
| AC08 | FR07 | Identity states pass | `tests/services/deviceIdentity.test.ts` T-ID-* |
| AC09 | FR08 | Doubles isolated and contract-faithful | `tests/services/fakeServices.test.ts` T-FAKE-* |
| AC10 | FR09 | Component smoke test renders, queries by role, presses | `tests/components/ServiceContext.test.tsx` T-CMP-* |
| AC11 | NFR03 | Global fetch/XHR blocked; default client can't leave the test | `tests/setup/networkIsolation.test.ts` T-NET-* |
| AC12 | NFR04 | Lint rejects `fetch`, `globalThis.fetch`, `XMLHttpRequest` outside api.ts | probe run (DEVELOPMENT_PROGRESS) |
| AC13 | NFR05 | `tsc --noEmit` 0 errors; ESLint 0 errors | `npm run check` |
| AC14 | NFR07 | Backend `makemigrations --check` and `pytest` pass on SQLite copy | DEVELOPMENT_PROGRESS backend section |
| AC15 | NFR08 | `expo export --platform web` bundles; `git diff` has no screen changes | DEVELOPMENT_PROGRESS |
| AC16 | NFR09 | `npm run check` = test + typecheck + lint, used by CI | `package.json`, `.github/workflows/checks.yml` |

## 3. Test design (EP / BVA / state)

Each invalid case changes **one** input, so one fault can't hide another.

### 3.1 API origin (`normalizeApiBaseUrl`)

| Partition | Representatives | Expected | Test |
|---|---|---|---|
| Valid origin | https host; http IP:port; 10.0.2.2; IPv6 | Same origin | T-CFG-01…03, 08 |
| Valid, needs normalising | trailing `/`, `///`, spaces, upper-case scheme | Normalised | T-CFG-04…07 |
| Empty | `''`, `'   '` | ApiConfigError | T-CFG-10, 11 |
| Wrong scheme / no scheme | `api.example.test`, `ftp://` | ApiConfigError | T-CFG-12, 13 |
| Has a path | `/api`, `/api/`, `/v1` | ApiConfigError (special `/api` text) | T-CFG-14…16, 22 |
| Has query / fragment / credentials / space | `?x=1`, `#top`, `user:pass@`, inner space | ApiConfigError | T-CFG-17…20 |
| Scheme only | `https://` | ApiConfigError | T-CFG-21 |

### 3.2 HTTP status and Retry-After

| Input | Partitions / boundaries | Test |
|---|---|---|
| Status | 400, 404, 409, 413, 429, 422, 401 (4xx) · 500, 502, 503, 504, 599 (5xx) | T-ERR-01…08 |
| Error body | usable string · not JSON · non-string · blank · no key · array · 300 chars (kept) · 301 chars (generic) | T-ERR-09…11 |
| Retry-After | missing · empty · text · negative · decimal · HTTP-date → 60 · `0`→1 · `1` · `60` · `61` · `300` · `301`→300 · spaces | T-RA-01…13 |
| Transport | fetch rejects → network · no answer by timeout → timeout · body stream fails → network · 8 s default (7999 ms not aborted, 8000 ms aborted) | T-API-39…41, 45 |
| 2xx body | HTML · empty · wrong shape · bad item · `deleted:false` → malformed | T-API-42, 43 |

### 3.3 Activity answer (`readActivity`)

| Field | Valid | Invalid | Test |
|---|---|---|---|
| ratings | 1, 5, null (present) | missing key, 0, 6, 2.5, boolean | T-VAL-03, 07, 10 |
| priorityScore | number, null (present) | missing, string | T-VAL-03, 10 |
| durationMin | omitted, null→omitted, 1 | 0, string | T-VAL-01, 04, 07, 10 |
| energy / sensory | omitted, 1–5 | 0, 6 | T-VAL-02, 10 |
| plannedStart/End | both omitted, both HH:mm | only one, bad time | T-VAL-01, 02, 10 |
| times | 00:00, 23:59 | 24:00, 9:00 | T-VAL-07, 10 |
| demand | LOW/MEDIUM/HIGH | lower case, "Must" | T-VAL-10 |
| extra fields | dropped | — | T-VAL-05 |

### 3.4 Device ID (state-based)

| State / input | Expected | Test |
|---|---|---|
| Storage empty | Generate, save, return | T-ID-02 |
| Valid ID saved | Return it, no generate, no write | T-ID-03 |
| Already loaded | Same ID, no second read | T-ID-04 |
| New service, same storage (restart) | Same ID | T-ID-05 |
| 3 concurrent calls | 1 generate, 1 write, 1 ID | T-ID-06 |
| Corrupt saved value (short, bad chars, empty) | Reject `corrupt`; value untouched; no generate | T-ID-07 |
| Read fails | Reject `storage-unavailable`; no generate | T-ID-08 |
| Write fails | Reject; unsaved ID not used | T-ID-09 |
| Failure then recovery | Retry reads storage again, returns SAVED ID | T-ID-10 |
| Generator gives invalid / throws / throws DeviceIdentityError | Reject; nothing saved | T-ID-11, 12, 12b |
| No secure random | Throw; `Math.random` never called | T-ID-22 |
| ID length 7 / 8 / 64 / 65 | refuse / accept / accept / refuse | T-ID-01, T-API-23, 24 |
| Identity fails → api.ts | 0 requests sent, for every scoped method | T-API-22, T-ID-30 |

## 4. Verification vs validation

All of the above is **verification** (built to the specification). M0 has no user-facing behaviour, so there is nothing for students to **validate** yet; the decisions in DEVELOPMENT_PROGRESS §M0 "Decisions needed" are product/process validation items for Luke.

---

## 5. Auth addendum (auth-aligned plan, decision D-A, 16 Dec 2026)

Scope: contracts and test doubles only. No screens, no token storage, no HTTP, no live calls.
The backend has no sign-in routes (checked `0f3d0b7`), so every shape is **PROVISIONAL** until M1c.

| ID | Requirement |
|---|---|
| M0-FR11 | A provisional `AuthService` contract: getState, subscribe, restore, signIn, register, refresh, signOut. |
| M0-FR12 | Provisional data shapes: `Credentials`, `RegistrationRequest`, `Account`, `TokenPair`, `SignOutResult`, `RegisterResult`, each labelled PROVISIONAL. |
| M0-FR13 | Sign-in states: initialising, guest, authenticating, authenticated, refreshing, error (a discriminated union; an account only when signed in). |
| M0-FR14 | A test-only fake auth service, part of every `createFakeServices()` set. |
| M0-FR15 | Error kinds: `unauthorized` (401), `forbidden` (403), `account-exists` (409 in the sign-in context). Sign-in errors use fixed messages that never reveal whether an email has an account. |
| M0-NFR10 | Tokens and passwords never appear in `AuthState`. |
| M0-NFR11 | Guest is the default; restore never rejects (on failure the state is a recoverable `error`). |
| M0-NFR12 | Refresh failing for network, 429 or 5xx keeps the session; only 401 ends it. Sign-out offline reports `revoked: false`. |
| M0-NFR13 | Still no HTTP outside `api.ts`; all new code lint-clean and JSDoc'd. |

**Behaviour change (not a refactor):** 401 was `rejected` and is now `unauthorized`, and 403 is now `forbidden`. T-ERR-07 was updated to the new rule; it was not weakened.

| Requirement | EP / BVA / state | Tests |
|---|---|---|
| FR11, NFR11 | restore: no session / session / unreadable storage | T-AUTH-01…03 |
| FR13 | guest → authenticating → authenticated; refresh: authenticated → refreshing → authenticated | T-AUTH-04, T-AUTH-10 |
| FR15, NFR11 | sign-in fails: wrong password / unknown email / empty password, all the same 401 message | T-AUTH-05 |
| FR11 | duplicate sign-in while one is running: coalesced, runs once | T-AUTH-06 |
| FR11 | network failure during sign-in | T-AUTH-07 |
| FR11, FR15 | register: new email (trimmed, lower-cased) / existing email in any case → 409 | T-AUTH-08, T-AUTH-09 |
| NFR12 | refresh: 401 → guest; network / 429 / 5xx → session kept; as guest → rejects, nothing runs | T-AUTH-11…13 |
| NFR12 | sign-out: online → revoked true; offline → revoked false, still guest | T-AUTH-14, T-AUTH-15 |
| NFR10 | no token or password in any state | T-AUTH-16 |
| FR11 | unsubscribe | T-AUTH-17 |
| FR14 | separate fake per services set | T-AUTH-18 |
| FR15 | status 401 / 403 / 402 (catch-all); auth-context 401 / 403 / 409 with fixed messages; other statuses in the auth context; general 409 is still a plan conflict; fallback words | T-ERR-07, 07b, 07c, T-ERR-20…25 |

