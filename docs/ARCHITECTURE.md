# UniEnable 2.0: architecture overview

Last updated: M0 (16 Dec 2026). Update this page only when a milestone changes how the parts depend on each other.

## 1. Layers and dependency direction

Arrows point from the part that **uses** to the part that **is used**. Nothing points upwards: services never import screens, and `api.ts` never imports services.

```mermaid
flowchart TD
  subgraph App["apps/mobile (React Native + Expo)"]
    Screens["Screens and components<br/>src/screens, src/components"]
    Ctx["ServiceProvider / useServices<br/>src/services/ServiceContext.tsx"]
    Contracts["Service contracts<br/>src/services/contracts.ts"]
    Local["Local / fake implementations<br/>(tests/mocks now; local ones from M1b/M10a)"]
    Remote["Remote adapters<br/>(from M4 / M6 / M10c)"]
    Api["api.ts: the only HTTP code<br/>+ apiConfig, apiErrors, apiValidation"]
    Identity["DeviceIdentityService<br/>src/services/deviceIdentity.ts"]
    Auth["AuthService contract (PROVISIONAL)<br/>src/services/contracts.ts + src/authTypes.ts<br/>fake: tests/mocks/fakeAuthService.ts"]
    Legacy["deviceId.ts (Luke's, in use today)"]
    Planner["scheduler.ts (Luke's planner)"]
  end
  Django["Django API (unienabler-backend)<br/>Render, Singapore"]
  DB[("PostgreSQL on Neon")]

  Screens --> Ctx --> Contracts
  Contracts --- Auth
  Auth -. "M1c (BLOCKED: no backend auth yet): remote adapter via" .-> Api
  Local -. implements .-> Contracts
  Remote -. implements .-> Contracts
  Remote --> Api
  Api -->|"getDeviceId (injected)"| Legacy
  Api -. "M6: switch to" .-> Identity
  Local --> Planner
  Api -->|"HTTPS JSON, X-Device-Id on task/plan routes"| Django --> DB
```

| Part | Responsibility | Must not |
|---|---|---|
| Screens / components | Show state, take input, call hooks/services | Call `fetch`, read storage, run the planner directly |
| `ServiceContext.tsx` | Hand services to screens (dependency injection seam) | Create services itself |
| `contracts.ts` | Describe what each service does, including errors | Contain implementation |
| Remote adapters (later) | Turn contract calls into `api.ts` calls | Make HTTP requests themselves |
| `api.ts` | Build requests, add `X-Device-Id` to scoped routes, time out, classify errors, validate answers | Retry changes automatically; send a scoped request without a valid ID |
| `apiConfig.ts` | Check and normalise `EXPO_PUBLIC_API_URL` | Guess a URL |
| `apiErrors.ts` | Map an HTTP answer to an error `kind` | Hide 5xx details in the message shown to students |
| `apiValidation.ts` | Check answers at runtime against `types.ts` | Cast unchecked JSON |
| `deviceIdentity.ts` | One stable anonymous ID per install; fail closed | Make HTTP requests or show UI |

Only `src/api.ts` may call `fetch` or `XMLHttpRequest`. ESLint enforces this (`eslint.config.js`, rule `no-restricted-globals`).

## 2. Current state vs target

| Part | Now (after M0) | Target |
|---|---|---|
| `App.tsx` | Starter: two plain buttons, Today / Talk placeholders | M1a: real shell + `ServiceProvider` |
| Services | Contracts + test doubles only | Real implementations per milestone (M3b speech, M4 phrases, M5 chat, M6–M9 activities, M10 planning) |
| `api.ts` | Factory `createApiClient` with injected fetch / identity / base URL; default `api` still uses `deviceId.ts` | M6: default client uses `DeviceIdentityService` with a real storage adapter |
| Device ID | `deviceId.ts` (AsyncStorage). **Falls back to a per-session ID if storage fails** (not fail-closed) | `deviceIdentity.ts`: fails closed. Switch is M6 and needs Luke's OK (AGENTS.md protects `deviceId.ts`) |
| Sign-in (optional) | M0 addendum: PROVISIONAL `AuthService` contract, `AuthState` union (initialising, guest, authenticating, authenticated, refreshing, error), test fake, error kinds `unauthorized` / `forbidden` / `account-exists`. No screens, no storage, no HTTP | M1a: guest default + guard seam; M1b: mock Login/Register; M1c: remote adapter through `api.ts` once backend Phase 0 exists (now BLOCKED). Tokens never in `AuthState`; native SecureStore, web in-memory (D-E) |
| Planner | `scheduler.ts` (TS), ported to `core/planner.py`; 301 parity cases agree | Unchanged |

## 3. Device identity and a scoped request (sequence)

```mermaid
sequenceDiagram
  participant S as Remote service (later)
  participant A as api.ts
  participant I as DeviceIdentityService
  participant K as KeyValueStorage
  participant D as Django API

  S->>A: activities()
  A->>I: getDeviceId()
  alt first call (or retry after a failure)
    I->>K: getItem("unienabler.deviceId")
    alt nothing saved
      I->>I: generateId() (Web Crypto UUID)
      I->>K: setItem(key, id)
      alt save fails
        I-->>A: reject DeviceIdentityError(storage-unavailable)
      end
    else saved value is invalid
      I-->>A: reject DeviceIdentityError(corrupt)
    else read fails
      I-->>A: reject DeviceIdentityError(storage-unavailable)
    end
  else already loaded
    I-->>A: same id (cached)
  end
  alt no valid id
    A-->>S: reject ApiIdentityError (NOTHING sent)
  else valid id
    A->>D: GET /api/activities, X-Device-Id: id
    alt 2xx and valid JSON
      D-->>A: { items: [...] }
      A-->>S: { items } (validated copy)
    else 4xx / 5xx / timeout / offline / bad JSON
      A-->>S: reject ApiError / ApiUnavailableError / ApiResponseError (kind says which)
    end
  end
```

Concurrent `getDeviceId()` calls share one pending load, so only one ID is ever generated per storage. The ID is a scope selector, not authentication: anyone who has it can use that scope.

## 4. External contract

The source-verified HTTP contract (backend commit `0f3d0b7`, API 0.2.0) is in `API.md` and in section 2 of the master prompt. M0 checked it against `core/api.py`, `core/activities.py`, `core/plans.py` and `core/middleware.py`; differences are listed in `docs/DEVELOPMENT_PROGRESS.md`.
