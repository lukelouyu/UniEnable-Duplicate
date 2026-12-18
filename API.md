# UniEnable-Duplicate API

**Luke owns the API.** If you need a new endpoint or a change, ask him. Its code is in a separate repo (`unienabler-backend`, Django).

- **Online link:** https://unienabler-api.onrender.com. The app uses it by default.
- **Try every endpoint in your browser:** https://unienabler-api.onrender.com/api/docs
- **Accounts are optional (v0.2.0).** Guests keep working with just a device ID; see [Accounts](#accounts-v020). Fake data only in fixtures.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/health` | Is the API running? Gives `{ "ok": true }` |
| `GET` | `/api/activities` | This phone's tasks, with their `priorityScore`. Add `?order=priority`, `?order=demand` or `?order=chronological` (the default). Only some days: `?from=2026-12-16&to=2026-12-22` (either one is optional) |
| `POST` | `/api/activities` | Add a task (body below). Gives back `{ "item": … }` (`201`). Send an `Idempotency-Key` header to make resends safe (see below) |
| `PATCH` | `/api/activities/:id` | Change a task. Mark done or not done: `{ "completed": true }`. Edit: send only the fields that change, e.g. `{ "name": "Essay draft", "durationMin": 45 }`. Gives back `{ "item": … }` |
| `DELETE` | `/api/activities/:id` | Delete a task. Gives `{ "deleted": true }` |
| `GET` | `/api/phrases` | The 9 Talk phrase cards |
| `POST` | `/api/auth/register` | Make an account and sign in (see Accounts) |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/refresh` | New token pair; the old refresh token stops working |
| `POST` | `/api/auth/logout` | Sign out (needs `Authorization`) |
| `GET` | `/api/auth/me` | The signed-in account (needs `Authorization`) |

| `POST` | `/api/plan` | **Plan my day.** Suggested times for one day, with a reason for each. **Nothing is saved** |
| `POST` | `/api/plan/adopt` | **Use this plan.** Saves the plan's times onto the tasks |

## Plan my day

### `POST /api/plan`

Send the day, and optionally the daily energy budget (the app offers 10, 15 or 20; the default is 15):

```json
{ "date": "2026-12-17", "preferences": { "energyBudget": 15 } }
```

You get back:

```json
{
  "date": "2026-12-17",
  "energyBudget": 15,
  "energy": 11,
  "overBudget": false,
  "sensoryClose": false,
  "items": [
    { "id": "…", "name": "Review slides", "start": "08:00", "end": "08:50", "reason": "Priority 96" },
    { "id": "…", "name": "Read chapter 3", "start": "09:15", "end": "09:35", "reason": "Priority 54 · Peak hours · 25 min after Review slides" }
  ],
  "missed": [
    { "id": "…", "name": "Essay", "reason": "Not enough time left in this window." }
  ],
  "rounds": [
    { "id": "…", "name": "Review slides", "start": "08:00", "minutes": 25, "breakMinutes": 5 }
  ]
}
```

- `items`: the suggested order. Show each `reason` so the student sees **why** a task comes first.
- `missed`: tasks that didn't fit, with a plain reason.
- `overBudget`: the day's Effort adds up to more than the budget. `sensoryClose`: two high Busy-ness things are less than 30 minutes apart. Show a gentle note for either.
- `rounds`: each task split into 25-minute focus rounds with breaks, for the focus timer.
- Only **flexible** tasks are planned: ones with a `durationMin`. A task without one is a fixed event (like a class) and keeps its own times.
- On today, the plan starts after the current time (Singapore time). A day that has passed gives `400`.

### `POST /api/plan/adopt`

When the student presses **Use this plan**, send back the same `date` and `preferences`, plus the plan's `items` (`id`, `start` and `end` are enough):

```json
{
  "date": "2026-12-17",
  "preferences": { "energyBudget": 15 },
  "items": [ { "id": "…", "start": "08:00", "end": "08:50" } ]
}
```

You get `{ "items": [ …that day's tasks… ] }`. Planned tasks now have **`plannedStart`** and **`plannedEnd`**. `startTime`/`endTime` don't change: they're still the task's window.

It gives **`409`** with a plain message, and saves nothing, when:
- a start time in the plan has already passed: *"A start time in this plan has passed. Please make a new plan."*
- the tasks changed since the plan was made: *"Your tasks changed since this plan was made. Please make a new plan."*

For a `409`, show the message and offer to make a new plan.

## Safe resends (`Idempotency-Key`)

`POST /api/activities` takes an optional `Idempotency-Key` header: a new random value (8–64 letters, numbers or dashes) for each task the student adds. If the same phone sends the same key again, for example because the network lost the first answer and resent the request, you get the task that was already made, with `200`, and no second task. `api.ts` does this for you.

- A bad key gives `400` and saves nothing.
- No key: works as before, and every request makes a new task.
- Keys are per phone. A key is remembered only while its task exists.

## Which phone? (`X-Device-Id`)

On first launch the app makes a random **device ID** and sends it as the `X-Device-Id` header with every request. Each phone only sees and changes **its own** tasks. `api.ts` does this for you (see `deviceId.ts`), so screens don't need to think about it.

- Task endpoints without the header give `400`.
- Another phone's task gives `404`, as if it didn't exist.
- Phrases are the same for everyone.
- When signed in, tasks belong to the **account**, not the phone (see below).

## Accounts (v0.2.0)

Signing in is optional. All errors use `{ "error": "…" }`.

| Request | Body | Answer |
|---|---|---|
| `POST /api/auth/register` | `{ "email", "password" }` (8–128 characters, no other rules) | `201 { "account": { "id", "email" }, "accessToken", "refreshToken", "claimedTasks" }`. Email already used: `409` with `"code": "account-exists"` |
| `POST /api/auth/login` | `{ "email", "password" }` | `200`, same shape. Wrong email **or** wrong password: the same `401` |
| `POST /api/auth/refresh` | `{ "refreshToken" }` | `200`, same shape, with a **new** refresh token. Unknown, expired, already used or signed-out token: `401` |
| `POST /api/auth/logout` | `Authorization: Bearer <access>`, `{ "refreshToken" }` | `200 { "revoked": true }` |
| `GET /api/auth/me` | `Authorization: Bearer <access>` | `200 { "id", "email" }` |

- **Access token:** sent as `Authorization: Bearer …` on task and plan requests. Lasts 30 minutes. The app keeps it in memory only.
- **Refresh token:** lasts 30 days and is replaced on every refresh. Using an old one again signs that account out everywhere. The app keeps it in the phone's secure storage.
- **Whose tasks:** with a valid `Authorization`, task and plan endpoints use the account's tasks from any phone. Without it, they use this phone's guest tasks. A bad or expired token gives `401` (the app refreshes once and tries again).
- **Moving guest tasks:** register and login move this phone's guest tasks (from `X-Device-Id`) into the account. `claimedTasks` says how many. After signing out, the phone is a guest again and doesn't see the account's tasks.
- **Limits:** login and refresh 10 a minute per IP, register 5 a minute; 5 wrong passwords for one email lock it for 15 minutes (`429`).

## A task

```json
{
  "name": "Tutorial preparation",
  "date": "2026-12-15",
  "startTime": "10:00",
  "endTime": "11:00",
  "demand": "MEDIUM",
  "importance": 4,
  "urgency": 5,
  "commitment": 3
}
```

- `name`, `date` (`YYYY-MM-DD`), `startTime` and `endTime` (`HH:mm`) and `demand` (`LOW`, `MEDIUM` or `HIGH`) are required.
- `importance`, `urgency` and `commitment` are 1–5, or `null` if the student didn't say.
- Optional: `durationMin`, `energy` (Effort, 1–5), `sensory` (Busy-ness, 1–5).
- The API adds `id`, `completed` and `priorityScore` = `urgency² × (importance + commitment)` (`null` if a rating is missing).
- After **Use this plan**, a planned task also has `plannedStart` and `plannedEnd` (`HH:mm`).

### Editing a task

- Send only the fields that change. The same checks as adding a task apply. For example, `endTime` must still be after `startTime`.
- Send `null` to clear a rating or `durationMin`. Without a `durationMin`, the task becomes a fixed event.
- `id`, `priorityScore`, `plannedStart` and `plannedEnd` can't be sent: the API sets them. Any other unknown field gives `400`.
- Changing `date`, `startTime`, `endTime` or `durationMin` clears `plannedStart`/`plannedEnd`, because the old plan no longer fits. Make a new plan.

### Limits

- At most **500 tasks** per phone. Adding more gives `400` with a plain message.
- At most **120 requests a minute**, of which 30 can be changes (add, edit, delete, plan). Over that gives `429`. A normal app never gets close. If it happens, there's probably a loop in a screen (for example, a `useEffect` that calls the API on every render).

## A phrase

```json
{ "id": "help", "group": "Help", "icon": "🙋", "label": "I need help", "text": "I need assistance." }
```

`label` is the short text on the card. `text` is the sentence shown big and spoken aloud.

## Errors

A problem gives a status code and `{ "error": "a plain message" }`:
- `400`: the request is wrong (the message says what to fix)
- `404`: not found
- `409`: the plan is out of date (see **Use this plan**)
- `413`: the request is too big
- `429`: too many requests in a minute: *"Too many requests. Please wait a minute and try again."*
- `500`: something broke on the server
