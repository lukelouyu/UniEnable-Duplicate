# 07 · Accessibility audit

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

**No claim of WCAG or platform-standard compliance is made.** Automated and emulator checks can't show screen-reader usability; no TalkBack or VoiceOver session happened and no student took part.

## What was checked, and how

| Area | Method | Finding |
|---|---|---|
| Labels, roles, ≥48 dp targets | Emulator layout dump (uiautomator), every button on Home, Talk, Show phrase, My phrase, Chat, Account, Quick add | All buttons have a label and role; all ≥48 dp tall (tab items 72 dp). Selected tab and group chips report selected state ✔ |
| Max system text (font scale 2.0) | Emulator, Home | No clipping; tiles go one per row; no mid-word breaks; tab label hyphenates ("Communi-cate") ✔. Chat and Quick add keyboard paths also checked at 2.0. Other paths remain unverified |
| Long values | 200-character phrase | Wraps fully, page scrolls, actions reachable ✔ |
| Keyboard | Chat and Quick add | DEF-002 retest via Fast Refresh at 1.0 and 2.0. Tabs hidden while typing. Send (148 px) and Save (149 px) were reachable by scrolling at 2.75 px/dp. Back and Save restored tabs. See report 05. |
| Speech | Audio logs | Speech only on Speak; Stop and Back cut it ✔ (not heard by ear) |
| Motion / flip | Screenshot | Only the message rotates; controls stay upright ✔ |
| Microphone | Permission denied | No prompt, no recording ✔ |
| Screen reader focus order, announcements, modal focus (UI02) | — | **Not tested**: no TalkBack on the image, no iPhone |
| Gesture equivalents (UI03) | Static grep | App has no swipe actions; reader gestures not tested |
| Jest a11y audit | `tests/integration/a11yAudit.test.tsx` | Passes (structure only) |

## Needs a person (with consent)

TalkBack and VoiceOver walkthroughs of every screen (UI02), reader-gesture check (UI03), max text on Plan/Talk/Account screens, keyboard behaviour on a physical phone, and student sessions per the Run rules. See report 11.

## Update · 17 Dec (latest)

- No new reader evidence. **Still no compliance claim.**
- Clean-launch keyboard checks at 1.0 and 2.0 confirmed DEF-002's fix.
- New **OBS-03**: with the keyboard open, Send can sit behind the keyboard until the user scrolls. That is a reachability risk for people who don't know to scroll.
- Account forms (AC02–AC04): errors appear in plain words on submit, input is kept and passwords stay masked. "Spoken once" was not tested.
