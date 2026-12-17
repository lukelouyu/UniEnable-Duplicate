# 08 · Coverage and gaps

> **Current status (17 Dec, latest):** see [CURRENT-STATUS.md](CURRENT-STATUS.md). 61 checks = 0 PASS · 0 FAIL · 61 BLOCKED (30 missing capability, 31 environment) · 0 NOT RUN. Release: **INSUFFICIENT EVIDENCE** (DEF-004 fixed and verified on Android, 17 Dec evening; NO-GO lifted). Sections below are history unless marked latest.

| Module | Checks | API half done | Android device part matched | FAIL | BLOCKED (feature absent) | BLOCKED (env / DEF-001) | NOT RUN |
|---|---|---|---|---|---|---|---|
| UI shared | 3 | — | Home max text only | UI01 | — | UI02, UI03 | — |
| Account (AC) | 6 | AC01, AC05, AC06 | AC06 "send nothing without ID" | — | — | AC01, AC05, AC06 | AC02–AC04 |
| Navigation (NA) | 6 | — | — | — | all 6 | — | — |
| Talk (TK) | 9 | TK01 | TK01, TK02, TK03, TK08, TK09 (offline) | TK04 | TK05–07 | TK01–03, TK08, TK09 | — |
| NUSMods (NS) | 10 | — | — | — | all 10 | — | — |
| Planning (DP) | 22 | DP01, DP02, DP09, DP10, DP13, DP14, DP15, DP17, DP18, DP19, DP21, DP22 | — (DEF-001) | DP01, DP02 | DP03–07, DP16 | DP08–10, DP13–15, DP17–19, DP21, DP22 | DP11, DP12, DP20 |
| Focus timer (FT) | 5 | — | — | — | all 5 | — | — |
| **Total** | **61** | **16** | | **4** | **30** | **21** | **6** |

## Biggest gaps, in order

1. **DEF-001**: no Plan check can run on Expo Go Android. Fix first, then rerun the device halves of DP01–DP22 (build checks) and AC01/05/06.
2. **No screen reader**: UI02/UI03 and every reader-on pass need a phone with TalkBack and an iPhone with VoiceOver.
3. **No iPhone at all.**
4. **No fault injection** for lost responses, slow/500/malformed: DP11, DP12, DP20, TK09 malformed.
5. **Not run yet**: AC02–AC04 on a device (mock auth).
6. **W features absent** (30 checks): navigation, NUSMods, focus timer, listen, set-time/series/search.
7. **No student sessions** (Run rules, consent needed).
