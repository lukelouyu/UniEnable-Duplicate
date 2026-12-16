# M1c: Auth API — BLOCKED

**Status:** ⛔ BLOCKED (16 Dec 2026). Nothing in the app was changed for M1c.
**Why:** the backend has no sign-in. M1c (a remote `AuthService` through `api.ts`) can't be built or tested against something that doesn't exist.
**Scope exception (decision D-C, option i):** M1d–M5 go ahead on the in-memory mock (`src/services/mockAuthService.ts`, built in M1b). Because the mock sits behind the same `AuthService` contract, M1c later is an adapter swap: screens don't change.

## 1. Evidence (read-only check, 16 Dec 2026)

Repo `unienabler-backend`, commit `0f3d0b7` ("Phase 4: task edits, date range, rate limits, task cap, weekly backups"), clean tree. Same commit as the M0 audit.

| Looked for | Found |
|---|---|
| Sign-in routes in `core/api.py` | None. Routes: `/health`, `/activities` (GET, POST), `/activities/{id}` (PATCH, DELETE), `/plan`, `/plan/adopt`, `/phrases` |
| JWT or token library in `requirements.txt` | None (Django, django-ninja, django-cors-headers, dj-database-url, psycopg, gunicorn) |
| Auth code (`jwt`, `token`, `login`) in Python sources | None. Only Django's default `django.contrib.auth` app and middleware, used by `/admin/` |
| Password hashing / validator settings | Django defaults only; not used by any API route |
| Auth tests | None |

The deployed Render service was **not** checked (no production contact); source-verified only.

## 2. Exact backend deliverables M1c needs (process condition 2)

Changing the backend needs Luke's separate authorisation. Shapes below are the app's PROVISIONAL ones (`src/authTypes.ts`); the backend's real contract replaces them, and `API.md` gets updated by Luke.

### 2.1 Five endpoints

| # | Endpoint | Purpose | Success | Failures the app already handles |
|---|---|---|---|---|
| E1 | `POST /api/auth/register` | Create an account (`email`, `password`) | 201 + account (+ tokens if registering signs in) | 400 field errors; **409** email taken (`account-exists`); 429 |
| E2 | `POST /api/auth/login` | Sign in | 200 + access + refresh token + account | **401** one message for unknown email and wrong password (non-enumerating); 429 |
| E3 | `POST /api/auth/refresh` | New access token from a refresh token | 200 + new access token (rotate refresh token) | **401** session over → app goes to guest; 429/5xx keep the session |
| E4 | `POST /api/auth/logout` | Revoke the refresh token | 204 | Offline → app signs out on the phone only (`revoked: false`) |
| E5 | `GET /api/auth/me` | The signed-in account | 200 + `{ id, email }` | 401 |

### 2.2 Tokens

- A JWT library (for example `djangorestframework-simplejwt` or `PyJWT`; Luke's choice) pinned in `requirements.txt`.
- Issue a short-lived access token and a longer refresh token; **rotate** refresh tokens and keep a revocation list (blacklist) so E4 really revokes.
- Accept `Authorization: Bearer <access>` on protected routes; add `Authorization` to the CORS allowed headers.
- Signing key from an environment variable on Render, never in Git.
- Web target (D-E, later): HttpOnly + Secure + SameSite=Lax cookies with CSRF protection from Django. Until then the web app keeps the session in memory only.

### 2.3 Passwords

- Hash with Django's password hashers (PBKDF2 default, or Argon2); never log or return a password.
- Rules (D-D, still provisional): minimum 8, maximum ≥ 64 (the app allows 128), no composition rules, allow any characters and spaces. When building, decide between NIST's 15-character minimum for single-factor or 8 + planned MFA.
- **Breached-password screening** at register (and password change), for example the Have I Been Pwned range API (k-anonymity), with a plain-words message.

### 2.4 Also needed

- Rate limiting on E1–E3 (the API already has a 429 / `Retry-After` pattern).
- Tests for every endpoint and failure above, in the backend's pytest suite.
- **Decision for Luke:** what happens to a guest's device-ID tasks when they sign in (keep per device, move to the account, or ask). Not in scope until this is decided.
- Deployed to Render, with the commit and URL recorded, before M1c starts.

## 3. Review checkpoint (time-box)

- **Date: not set.** 30 Dec 2026 was proposed; Luke set it aside for now (16 Dec 2026).
- At the checkpoint, Luke decides one of:
  1. backend Phase 0 is authorised: build §2, then start M1c;
  2. keep the exception: the mock stays through the MVP; review again after testing (25 Feb 2027);
  3. drop accounts from the MVP scope.
- Until then: Account screens say accounts last only until the app closes; nothing about accounts is sent or saved.

## 4. What M1c will be, once unblocked

`createRemoteAuthService()` in `src/services/` calling E1–E5 through `api.ts` only, with the `'auth'` error context already in `apiErrors.ts`; tokens in Expo SecureStore on phones and in memory on the web (D-E); contract tests against the real responses; swap it in `appServices.ts`.
