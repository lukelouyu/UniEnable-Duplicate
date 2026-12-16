# UniEnable-Duplicate API

**Luke owns the API.** If you need a new endpoint or a change, ask him. Its code is in a separate repo (`unienabler-backend`, Django).

- **Online link:** https://unienabler-api.onrender.com. The app uses it by default.
- **Try every endpoint in your browser:** https://unienabler-api.onrender.com/api/docs
- **No login yet. Fake data only:** no real names, phone numbers or student details.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/health` | Is the API running? Gives `{ "ok": true }` |
| `GET` | `/api/activities` | This phone's tasks, with their `priorityScore`. Add `?order=priority`, `?order=demand` or `?order=chronological` (the default) |
| `POST` | `/api/activities` | Add a task (body below). Gives back `{ "item": … }` |
| `PATCH` | `/api/activities/:id` | Mark done or not done: body `{ "completed": true }` |
| `DELETE` | `/api/activities/:id` | Delete a task. Gives `{ "deleted": true }` |
| `GET` | `/api/phrases` | The 9 Talk phrase cards |

Coming later (Luke): `POST /api/plan` (Plan my day) and `POST /api/plan/adopt` (Use this plan).

## Which phone? (`X-Device-Id`)

There's no login yet, so on first launch the app makes a random **device ID** and sends it as the `X-Device-Id` header with every request. Each phone only sees and changes **its own** tasks. `api.ts` does this for you (see `deviceId.ts`), so screens don't need to think about it.

- Task endpoints without the header give `400`.
- Another phone's task gives `404`, as if it didn't exist.
- Phrases are the same for everyone.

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

## A phrase

```json
{ "id": "help", "group": "Help", "icon": "🙋", "label": "I need help", "text": "I need assistance." }
```

`label` is the short text on the card. `text` is the sentence shown big and spoken aloud.

## Errors

A problem gives a status code and `{ "error": "a plain message" }`:
- `400`: the request is wrong (the message says what to fix)
- `404`: not found
- `413`: the request is too big
- `500`: something broke on the server
