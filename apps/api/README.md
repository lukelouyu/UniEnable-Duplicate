# UniEnable-Duplicate API

A small Node.js API. **Luke owns it.** If you need a new endpoint or a change, ask him.

- Runs at **http://127.0.0.1:3001** when you run `npm run dev` (or `npm run dev:api`).
- Keeps its data in `apps/api/data/db.json`. **Delete that file** to start again with the sample data.
- **No login yet.** It only accepts connections from your own computer. Don't put it on the public internet.
- Tests: `npm test` (in the repo's main folder).

## Endpoints

| Method | Path | What it does |
|---|---|---|
| `GET` | `/api/health` | Is the API running? Gives `{ "ok": true }` |
| `GET` | `/api/activities` | All tasks, with their `priorityScore`. Add `?order=priority`, `?order=demand` or `?order=chronological` (the default) |
| `POST` | `/api/activities` | Add a task (body below). Gives back `{ "item": … }` |
| `PATCH` | `/api/activities/:id` | Mark done or not done: body `{ "completed": true }` |
| `DELETE` | `/api/activities/:id` | Delete a task. Gives `{ "deleted": true }` |
| `GET` | `/api/phrases` | The 9 Talk phrase cards |

Coming later (Luke): `POST /api/plan` (Plan my day) and `POST /api/plan/adopt` (Use this plan).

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
- `500`: something broke on the server
