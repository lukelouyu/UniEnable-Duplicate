# Cold-launch verification · 17 Dec 2026, evening

Scope covers DEF-001, DEF-002 and DEF-003 on UniE_Compact_API35, Android 15, Expo Go, reader off. The working tree on feature/home-screen at c9dd467 includes uncommitted Home, identity, keyboard, campus-date and idempotency changes plus the revised Chat composer. DEF-004 fault injection is outside this run.

## Build and test controls

Private Django was already responding on 127.0.0.1:3001. The existing Metro instance used a proxy. We restarted Metro using metro.sh real with a cleared cache and verified the Android bundle points directly to 10.0.2.2:3001. Metro reported CI mode with reloads disabled. The Android bundle URL had hot=false. No Fast Refresh or runtime JavaScript injection was used.

The test force-stopped Expo Go before each cold launch. The harness checked Django health, Metro status, emulator connectivity and the app source fingerprint before device actions. Earlier attempts affected by another session editing Chat or changing the emulator text size were excluded. All timestamps in the HTTP excerpts are Windows host times. The private server clock started at Jan 27 2027 07:30 SGT. The emulator clock ran forward between boundary checks.

## DEF-001 · verified

Home and Plan loaded the two existing synthetic tasks. Two rapid taps on [Save](evidence/save.png) with the keyboard open produced one 201 and [one new task](evidence/saved.png). Independent GETs for the same ID showed completed false, [true](evidence/done.png), then [false](evidence/reopened.png). After another force-stop and [cold launch](evidence/persist.png), the task was still open. The two PATCH requests returned 200 for the same ID. See the [redacted request trace](evidence/identity-http.txt).

## DEF-002 · verified for the tested flows

| Android font scale | Chat with keyboard | Back to Talk | Reopened chat | Quick add |
|---|---|---|---|---|
| 1.0 | [Reply](evidence/fs1reply.png) | [Tabs restored](evidence/fs1back.png) | [History](evidence/fs1history.png) | [Save](evidence/save.png) |
| 2.0 | [Reply](evidence/fs2reply.png) | [Tabs restored](evidence/fs2back.png) | [History](evidence/fs2history.png) | [Save](evidence/largesave.png) and [confirmation](evidence/largesaved.png) |

With the keyboard open the tabs hid and Send remained above the keyboard for both speakers. Empty Send was disabled. Back dismissed the keyboard. Both exact messages survived reopening Chat in the same session. The [keyboard trace](evidence/keyboard.txt) shows Send bounds and the large-text Save request. Each Save created one task, confirmed by private API readback.

Quick add required scrolling to Save. At 2.0 the conversation also required scrolling to reach the speaker selector and Back. The old OBS-03 Send obstruction did not recur in this two-message exchange. Longer threads and switching speakers with an unsent draft remain unverified here. The large-text run continued after correcting the scroll gesture to reach Back. Only the exchange with the two exact messages is counted.

## DEF-003 · verified in both time zones

The campus date changed from Jan 26 to Jan 27, 2027 at 16:00 UTC on Jan 26. We tested resume by advancing both clocks while Android Settings was in front. We then reset the emulator to 15:59:45 UTC, left Plan open as its clock crossed the boundary and advanced the private API clock at the boundary. Finally we force-stopped Expo Go and reopened it on the new campus day.

| Device zone | Cold before | Resume | Plan left open | Cold after |
|---|---|---|---|---|
| Singapore | [Plan](evidence/sgbefore.png) | [Plan](evidence/sgresume.png) | [Before](evidence/sgopenbefore.png) → [After](evidence/sgopen.png) | [Plan](evidence/sgafter.png) · [Home](evidence/sgafterhome.png) |
| UTC | [Plan](evidence/utcbefore.png) | [Plan](evidence/utcresume.png) | [Before](evidence/utcopenbefore.png) → [After](evidence/utcopen.png) | [Plan](evidence/utcafter.png) · [Home](evidence/utcafterhome.png) |

In both zones Jan 26 was empty. Plan then showed Debug CG3207 and Home showed CS2113 T5 COM1-0210. The [request trace](evidence/rollover.txt) shows the Jan 27 filters even while the UTC device still read Jan 26. The [build record](evidence/build.txt) includes the matching bundle hashes and DEF-001 readbacks.

We removed the temporary tasks, retained the two existing synthetic tasks and restored Singapore time, font scale 1.0 and the private clock to 07:30 SGT. This run reused the existing guest identity. It does not establish fresh-install behavior, physical device, TalkBack or iOS coverage. [All 61 acceptance checks](../2026-12-16/CURRENT-STATUS.md) remain BLOCKED.
