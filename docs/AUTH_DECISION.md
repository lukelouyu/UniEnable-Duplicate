# Auth decision for this release

Date: 17 Dec 2026. Status: **DECIDED: option (i), real sign-in (owner, 17 Dec 2026). BLOCKED on Luke** (see the questions at the end). Until his routes exist in API.md and on the server, auth stays the
in-memory mock (`createMockAuthService`) and is listed as MOCK in
`docs/REAL_BACKEND_INVENTORY.md`. It must never be described as working sign-in.

## Facts this rests on

- The backend has no auth routes. `config/urls.py` mounts only `api/`. `core/api.py` has health,
  activities, plan, plan/adopt and phrases, with no register, login, refresh, logout or token route.
- Tasks belong to a **phone**, not a person: the server scopes them by the `X-Device-Id` header.
- The app already treats guest as the default. In `src/auth/screenAccess.ts`, every screen is
  `'public'` (home, plan, communicate, unavailable, account, login, register).
- `AccountScreen.tsx` already says "You don't need an account" and "For now, accounts are kept
  only until you close the app." It still shows **Sign in** and **Create an account** buttons,
  and those go to the mock.
- The auth types in `src/authTypes.ts` and the `AuthService` contract in
  `src/services/contracts.ts` are marked PROVISIONAL. They expect Bearer access and refresh tokens.
- The mock auth is included in the production Android bundle. The inventory shows how this was
  checked.

## Option (i): real sign-in. Luke builds the endpoints.

**What it takes**

| Who | Work |
|---|---|
| Luke (backend) | Add `POST /api/auth/register`, `/login`, `/refresh` and `/logout`. Choose the token scheme, lifetimes and password hashing (Django's own hasher), plus rate limits on login and register. Decide how tasks relate to accounts: do they stay per device, move to the account, or merge on first sign-in? This means a migration on `Activity` and changes to `my_tasks()` and `find_activity()`. Deploy it to Render. |
| Luke (contract) | Document the routes, errors and token rules in `API.md`. Only Luke may change `API.md`. |
| App | Write `src/services/remoteAuthService.ts` in the same shape as `remoteActivityService.ts`, with calls only through `api.ts`. Add auth routes and `Authorization: Bearer` handling to `api.ts`. Swap it in at `appServices.ts:40`. Write tests first for every state change in `AuthState`. |
| App + owner | **Token storage needs a ruling.** The rule is "saved data goes to the API, never the phone". A refresh token that survives an app restart has to be stored on the phone, and `expo-secure-store` is not installed. Without that, a user is signed out every time the app closes, which is the same experience the mock gives today. |
| QA | Add new checks to the manual checklist and the acceptance suite: register, log in, wrong password, refresh, log out, and a second phone on the same account. |

**Costs and risks**
- It is blocked on Luke for both the endpoints and a deploy. The app side cannot start until
  `API.md` defines the routes, because no client call may be written to a URL that does not exist.
- It changes data ownership, which is the biggest backend change so far, and it touches every
  query that uses tasks.
- It adds a security surface: password storage, token theft and brute force. All of it needs
  review before submission.
- It adds release criteria checks that need a real device.
- Rough size: several days of backend work plus about 1–2 days in the app, after the contract is set.

## Option (ii): sign-in is out of scope for this release

**What it takes (app only, no backend work)**

| Work | Detail |
|---|---|
| Account screen | Remove the Sign in and Create an account buttons, or hide them in production builds. Say it in plain words, for example: "Accounts aren't available yet. Everything in the app works without one. Your tasks are saved for this phone." Tests are written first. |
| Login and Register screens | Make them unreachable in this release, kept in the code for later. `screenAccess.ts` keeps **every** screen `'public'`, so a guest can use every tab. |
| Mock in the build | Stop `createMockAuthService` from reaching production. Either use a guest-only `AuthService` that is always `'guest'` and has no register or login, or keep the mock for dev and tests only. Proof: rerun the bundle grep in the inventory and get **0** hits. |
| Release criteria | List sign-in as out of scope, and mark the auth checks in the manual checklist as not part of this release. |

**Costs and risks**
- Tasks are tied to the phone. Reinstalling or changing phones loses access to them, and no
  sync is possible. The Account screen should say so honestly.
- Real sign-in comes later. The PROVISIONAL contract stays, so option (i) is still possible later
  without changing the screens.
- Rough size: under a day, all in the app, with no dependency on Luke.

## Recommendation

Option (ii) for this release, if the goal is a submission that rests on evidence soon. It needs
no new endpoints, and it takes a mock out of the production build. Option (i) is the right choice
only if accounts are a requirement for this submission. The owner decides.

## Decision

- [x] Option (i): real sign-in. Before any app work, Luke has to confirm the endpoint list, the token scheme, how tasks relate to accounts, and the token storage on the phone.
- [ ] Option (ii): out of scope for this release.

Chosen by: owner (in chat)  Date: 17 Dec 2026

## What to ask Luke if (i) is chosen

1. Will you add `/api/auth/register`, `/login`, `/refresh` and `/logout`, and document them in `API.md` (request and response bodies, errors, token lifetimes)?
2. After sign-in, are tasks tied to the account or still to the device? What happens to a guest's existing tasks?
3. May the app store a refresh token on the phone (secure storage), as an exception to "never save on the phone"?
4. When can it be deployed to `unienabler-api.onrender.com`?
