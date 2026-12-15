# UniEnable-Duplicate

An accessible app for university students, built with **React Native (Expo)** and a small **Node.js** API.

The MVP (due 10 Jan) has two parts:
- **Today**: your tasks, and **Plan my day**, which suggests what to do when.
- **Talk**: phrase cards you can show or speak aloud, and a Me / Them chat.

## 👉 New here? Open the starting kit

Everything you need to start is in **[startingkit/](startingkit/README.md)**: the guides, in order, plus the Figma designs, screen pictures, logo and colours.

## Quick start

You need **Node.js 24** and **Git**. Then, in this folder:

```powershell
npm install
npm run dev
```

- The app opens at http://localhost:8081.
- The API runs at http://127.0.0.1:3001 (try http://127.0.0.1:3001/api/phrases).

## What's in this repo

```
startingkit/   ← START HERE: guides, design kit, pictures
apps/mobile/   ← the app (React Native + Expo). Map: apps/mobile/src/README.md
apps/api/      ← the API (Node.js). Endpoints: apps/api/README.md
```

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the API and the app (in the browser) together |
| `npm run dev:mobile` | Start the app for your phone (scan the QR code with Expo Go) |
| `npm run typecheck` | Check the app's code for mistakes |
| `npm test` | Run the API tests and the planner tests |

## Rules

- **Saved information lives on the API, never on the phone.** See [startingkit/TEAMMATE_GUIDE.md section 7.5](startingkit/TEAMMATE_GUIDE.md#75-saving-always-on-lukes-server-never-on-the-phone).
- **The API has no login yet.** Use fake data only, and don't put it on the public internet until it has one.
- **Accessibility is required:** every button has a label and is at least 48 tall, and screens work with the largest text size and a screen reader.
