# 02 · Test strategy

**Scope:** the 61 checks in `docs/REAL_USER_E2E.md`, three personas (A, B, C), seven modules. Build checks run against the app build; **W** checks need features that aren't built and are BLOCKED with the missing capability named (report 03).

## Layers (and what each can prove)

| Layer | Tool | Proves | Never proves |
|---|---|---|---|
| Unit / screen | Jest + Testing Library on fakes | Logic and structure regressions | Server persistence, device behaviour (not counted as execution) |
| API acceptance | `apps/mobile/acceptance/` (Jest, Node) against a **private disposable Django** on `127.0.0.1`, fresh SQLite, server clock frozen by file, seeds from the spec | The API half of each check, with independent `GET` readback | Anything on a phone |
| Device | Android 15 emulator + Expo Go, driven by `adb`/uiautomator; screenshots, layout dumps, server log, audio logs | Android layout, targets, labels, flows, request counts at reader off | TalkBack/VoiceOver usability, iPhone, physical-phone speech/permissions, student experience |
| Manual | Report 11 checklist, consenting participants, physical phones | Everything the Run rules reserve for people | — |

## Rules followed

- Time frozen at Wed 27 Jan 2027 07:30 SGT on the server; phone clock set to the same day.
- Live API never used; `EXPO_PUBLIC_API_URL` pointed at the private server and checked in its request log.
- No real student data; synthetic seeds only. No participant contacted.
- Statuses PASS / FAIL / BLOCKED / NOT RUN; BLOCKED and NOT RUN never turned into PASS. A check is PASS only when both platforms, default and max text, reader on and off, and readback agree.
- FAIL records the first divergent step and evidence. No app defect was fixed during the cycle.

## Risks to the strategy

- No iPhone and no TalkBack image: every device check stays BLOCKED at best.
- DEF-001 stops every scoped request on Expo Go, so Plan device halves can't run until it's fixed.
- No fault-injection proxy: DP11, DP12, DP20 and TK09 malformed stay NOT RUN.
