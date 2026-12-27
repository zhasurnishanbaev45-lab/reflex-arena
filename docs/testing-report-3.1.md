# Reflex Arena 3.1.0 · independent review candidate

27 December 2026 · macOS · local production builds · scoring v2. See [defect matrix](defects-3.1.md), [baseline](audit-3.1.md) and [pending field acceptance](manual-acceptance-3.1.md).

## Automated checks

The 3.0 checkpoint passed 47 unit tests and 26 browser tests per engine before edits. For 3.1, lint, strict type checking, Vitest (53/53 across seven files) and the root production build passed. The browser table counts distinct checks covered across runs. Focused retries do not add to the denominator.

| Browser | Coverage | Execution detail |
| --- | --- | --- |
| Chrome | 37/37 | Final default suite |
| Firefox | 37/37 | 34/34 plus targeted concurrency and expanded recovery runs |
| WebKit | 37/37 | 33/34 plus corrected case and targeted concurrency and expanded recovery runs |
| Chrome extras | 2/2 | Real-clock rehearsal and offline screenshot tournament |
| Chrome nested build | 2/2 | Scoped paths and rendered challenge QR |

The five-case safety file passed in Firefox and WebKit after expansion. A focused pair in each engine also verified that a touch-only official run ignored a mouse click before accepting the tap, and that simultaneous requests produced exactly one station owner. One intermediate Chrome rerun had 34 passes and a missing test title because I expanded the recovery cases while its worker was running. I restarted with the final test sources.

The default suite includes seven audio checks. It exercises all three rounds, score and ghost persistence, isolated input restrictions, QR decoding, alias management, cross-tab synchronization, focus loss, quit, reload, simultaneous start requests, PIN controls, emergency recovery, offline operation, accessibility and PNG export. The actual 3.0 mouse-to-phone reproduction failed to find positive points. The new receiver policy passed for all three sender configurations. An old assertion expecting a released seat to erase an attempt was intentionally replaced with consumed-attempt and single-restoration assertions.

During validation, the first nested preview reused an existing root server. Isolated ports fixed that setup. Earlier Firefox and WebKit runs stopped after ten cases and left occupied ports. Both were restarted on independent ports. An initial extended Chrome run passed 35/36 and WebKit passed 33/34. The new test selected two Leaderboard buttons. Scoping it to the result panel and verifying the two finishes fixed the ambiguity. No gameplay assertion was removed.

## Recovery and migration

- All three production browser engines used the saved 2.2 build. The worker waited for the old client. The stored rows and settings matched after offline launch, the recorded rival was available and all 13 audio and font responses had data.
- Schema 1 fixtures cover completed tournaments with real v2 row structure and a live qualification roster. An unsupported schema aborted the version-change transaction. Reading the original version confirmed rollback. A corrected fixture upgraded and reloaded twice without duplication. These tests used disposable databases.
- Fault injection covered a quota exception and an aborted transaction. One path reloaded to resume the pending save, another held a competing write transaction during Retry save, and a third rejected an unrelated emergency file before accepting a matching one. No official finish was counted before commitment.
- The local nested build passed two additional Chrome checks for direct routes, worker scope, offline audio and gameplay, and a locally intercepted HTTPS QR origin. No deployment occurred.

## Reproduce

Use Node with npm, installed Chrome and Playwright Firefox and WebKit. Run commands sequentially. Set BASELINE_DIR to a separate 2.2 dist for exact migration testing. Without a prior bundle the worker test explicitly uses consecutive current-build fixtures.

```sh
npm ci
npx playwright install firefox webkit
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
FIREFOX=1 npm run test:e2e
WEBKIT=1 npm run test:e2e
REALTIME=1 EVIDENCE=1 npm run test:e2e
ARENA_BASE=/reflex-arena/ npm run build
ARENA_BASE=/reflex-arena/ npm run test:e2e -- paths.spec.ts qr.spec.ts
npm run build
```

## Performance and inspection

The Chrome real-clock offline test measured 99.234 seconds from countdown through results including 90 seconds of play. Twenty consecutive resets left a single gameplay canvas per restart. Unit tests include 300 deterministic simulations. The production JavaScript bundle measured 1,553.91 kB minified and 447.43 kB gzip. Vite warned about large chunks and ignored library directives. These observations do not measure sustained frame rate or input latency.

Git comparisons against 4f532cb found no changes in the engine, geometry, scoring code or the eight recordings. Review of sharing paths also identified public tournament leaderboard JSON as a seed exposure. That public export is suppressed. Trusted operator JSON still contains schedules and historical aliases. Keep it private. The tournament importer caps files at 20 MB. Check size and recovery before long events.

## Visual review and unverified work

The screenshots below are actual automated captures using synthetic aliases. The operator panel, live gap, phone layout, challenge and podium were visually reviewed. No hands-on field play, graphical IDE debugging, physical QR scan, real hardware latency study, forced OS restart or volunteer study was performed. Storage eviction, malicious local changes and shared-screen observation remain possible.

[Desktop](home-1440.png) · [Phone](home-390.png) · [Dashboard](screens/dashboard.png) · [Signal](screens/signal.png) · [Memory](screens/memory.png) · [Decision](screens/decision.png) · [Live](screens/live.png) · [Challenge](screens/challenge.png) · [Profile](screens/profile.png) · [Mobile](screens/mobile.png) · [Landscape](screens/landscape.png) · [Championship](screens/championship.png) · [Winner card](screens/champion-card.png)
