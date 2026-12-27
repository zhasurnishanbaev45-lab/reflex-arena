# Reflex Arena 3.0 · candidate verification

27 December 2026 · macOS · Node 26.15.0 · npm 11.21.3 · production preview on localhost port 4173. Tests used isolated browser contexts. No real participant records or volunteer ratings were used.

## Results

Baseline 252ed74 passed lint, strict type checking, 35/35 unit tests, build and 20/20 Chrome tests including a 99.197 s offline rehearsal. The original tests remain in the suite.

| Candidate check | Observed result |
| --- | --- |
| npm run lint | Passed |
| npm run typecheck | Passed |
| npm run test | 47/47 across seven suites, including 300 deterministic simulations |
| npm run build | Passed, generated worker and production assets |
| Chrome with REALTIME and EVIDENCE | 27/27 (3.1 minutes) |
| Firefox | 25/25 |
| WebKit | 25/25 |
| Additional rendered QR test, run separately | Chrome 1/1, Firefox 1/1, WebKit 1/1 |

## Reproduction

Install Chrome and run these commands from the project root. Stop other previews first. For an exact upgrade rehearsal, build 252ed74 in a separate directory with npm ci and npm run build. Set BASELINE_DIR to its absolute dist directory. Without that or the local checkpoint, the test explicitly reports a consecutive-build simulation using 3.0. The QR case is now included in every default suite.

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
```

## What was verified

- Browser runs covered input geometry, timing, audio decoding and voice behavior, mobile unlock, interrupted ranked runs, practice, saved heats, local ghosts, PNGs, admin, keyboard, display preferences and 20 consecutive resets. Each reset left one gameplay canvas on restart and no observed page errors. This is a lifecycle check, not a heap measurement.
- The offline tournament test registered two aliases, interrupted a run, reconnected a late spectator, exhausted a qualification allowance, froze results, played finals, archived and restored a completed backup in a fresh cached profile with networking disabled. Unit cases cover duplicate registration, ties, invalid transitions, eligibility and damaged backups.
- Each engine installed the stored 2.2 bundle, changed music volume and recorded a ranked finish. The new worker waited alongside the old cache. After the old client left, one cache remained. Offline 3.0 showed the previous ghost and exactly matching IndexedDB rows and settings. All eight audio and five font responses contained data. This verified a controlled fixture, not every possible user archive.
- The challenge tests reject incompatible, oversized and corrupt input, reproduce seeded targets, race a ghost offline, rematch, reimport a file and check that the local board stays empty. The separate test serves dist through a Playwright-intercepted HTTPS origin, decodes the actual on-screen QR pixels with jsQR and opens the matching link. No public site or camera was used.
- Profile checks cover missing telemetry, normalized axes, style thresholds and ties, history and three new PNG dimensions with a 16-character alias. Classic export remains covered. The playtest test checks opt-in, replay, abandonment, skipped ratings and absence of an alias in aggregate data.

## Observations and limitations

The offline Chrome run took 99.709 seconds from Begin countdown through ranked results, including 90 seconds of play and three countdowns. It observed the round prompts without automated scoring inputs. The separate capture run used a controlled clock and real pointer and keyboard events. The preview build produced a 1,543.67 kB minified JavaScript bundle (444.03 kB gzip). Vite warned about chunk size and ignored library directives. Cache before opening the booth. No sustained FPS, physical input latency, screen-reader audit, acoustic measurement or hardware benchmark was performed.

During development a browser test targeted a decorative canvas and another checked archive persistence too soon. The tests now wait for the gameplay canvas and committed history. The first Firefox run passed 24/25. Fetching cache installation requests offline failed. Requesting each URL directly, as a normal consumer does, passed the full rerun. An initial QR test lost a proxy response during teardown. Direct local file fulfillment eliminated that dependency.

Mobile and spectator checks use browser viewports and emulated touch. Test a physical phone, venue screen, speaker levels, network loss and backup recovery on site. Timers can be throttled. Browser data can be evicted. Public aliases and challenges are unverified. No real volunteer study has been conducted.

## Evidence gallery

The captures use automated inputs and synthetic aliases in a disposable browser profile. The tournament was played through the production UI while offline. Cards are actual downloads. The dashboard is an element capture. No sample competitors are seeded into normal play.

- [Desktop home](home-1440.png) · [Phone home](home-390.png)
- [Signal Rush](screens/signal.png) · [Pattern Recall](screens/memory.png) · [Decision Storm](screens/decision.png)
- [Dashboard](screens/dashboard.png) · [Live match](screens/live.png) · [Standings](screens/standings.png) · [Lineup](screens/lineup.png) · [Champion](screens/championship.png)
- [Challenge](screens/challenge.png) · [Reflex Profile](screens/profile.png) · [Result card](screens/card.png) · [Champion card](screens/champion-card.png)
- [390 × 844](screens/mobile.png) · [844 × 390](screens/landscape.png). Desktop coverage includes 1280 × 720, 1440 × 900 and 1920 × 1080.
