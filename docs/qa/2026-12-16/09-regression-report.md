# 09 · Regression report

> **17 Dec evening · Android retest** — DEF-001 persistence, DEF-002 keyboard handling and DEF-003 campus rollover held on one Android bundle with Fast Refresh off. Rollover covered cold start, resume and Plan left open in Asia/Singapore and Etc/UTC. See the [cold-launch evidence](../2026-12-17-cold-verification/README.md). Acceptance remains at 61 BLOCKED.

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

Baseline: 16 Dec 2026 on `c9dd467` (before the Home change). Re-run: 17 Dec 2026 on the working tree with the Home change.

| Suite | Baseline (16 Dec) | Re-run (17 Dec) | Change |
|---|---|---|---|
| `npm run typecheck` | exit 0 | exit 0 | — |
| `npm run lint` | exit 0 | exit 0 | — |
| Node planner tests | 11/11 | 11/11 | — |
| Jest | 37 suites, 505/505 | 42 suites, 556/556 | +5 suites, +51 tests (Home); older tests updated for Home-first launch and tab names, none weakened (independent review checked) |
| API acceptance, private Django | 21/21 (×3) | 21/21 (×2 more) | — |
| Backend `pytest` | 355 passed | not re-run (backend unchanged) | — |

## Device behaviour compared with the baseline

- DEF-001 was present before and after the Home change (same message on Today/Plan). The Home change didn't cause or fix it.
- DEF-002 (keyboard and tab bar) was first seen on the baseline quick-add form (16 Dec, `s7-keyboard-up.xml (16 Dec: tabs at y 1301–1488 px, Save pushed below them)`) and again in the chat (17 Dec). Not caused by Home; tab bar heights changed (72 dp items), so re-check after any fix.
- Talk flows matched their Jest expectations on the device apart from DEF-002.

No regression found that the Home change introduced in the checks run.

## DEF-002 regression · 17 Dec

Before the production edits the two TabBar cases found three tabs instead of zero, and Chat Back made zero keyboard dismissal calls. The focused run went from 3 failed and 25 passed to 28/28. Full checks passed with typecheck and lint exit 0, Node 11/11, Jest 562/562 across 42 suites, and private Django acceptance 21/21. Logs are in S/runs/k-*.log.

The original Metro session served an older Android bundle on launch. After refreshing the two compiled modules, Send and Save worked with the keyboard open at text 1.0 and 2.0. Report 05 records the evidence and limits. Repeat on a fresh Metro build before closing release verification.
## DEF-003 regression · 17 Dec

Before app edits, the UTC run failed 15 of 61 focused cases across dates, Home, AppHome and TodayFlow. The original helper returned Jan 26 at 16:00Z. Explicit SGT fixtures also exposed Home using the device clock. A stricter test opening Home at 23:59:45 SGT failed before the timer was aligned to the next minute.

After the fix, the focused UTC run passed 61/61. The full local SGT run passed 565/565 Jest tests in 42 suites and 11/11 Node tests. Typecheck and lint exited 0. Private Django acceptance passed 21/21. See S/runs/d3-red.log, d3-minute-red.log, d3-utc-final.log, d3-full.log and d3-acceptance.log. Report 05 links the emulator screenshots and request trace for both zones.

## Clean-launch and Phase C regression · 17 Dec (latest)

- **No code changed** in this session.
- Fresh `--clear` Metro, cold Expo Go: DEF-001, DEF-002 and DEF-003 all held. See `../2026-12-17-clean-launch/README.md`.
- typecheck 0, lint 0, Jest 42 suites 565/565, private acceptance 21/21 (`../2026-12-17-clean-launch/evidence/acceptance.log`). Node planner tests were not re-run separately.
- **New defect, not a regression:** DEF-004 (duplicate POST after a lost response). It sits in the platform networking path, which the Home change didn't touch.
