# Reflex Arena 3.2 RC verification

27 December 2026 · local macOS project · Node 26.15.0 · npm 11.21.3 · installed Chrome and Playwright Firefox/WebKit

## Scope and reproduction

The clean 3.1 base 1188157 passed lint, type checking, build and 37 Chrome cases. The original Vitest invocation reported 106 tests because it discovered a second source tree in an ignored checkpoint. There were 53 distinct baseline cases. The new command excludes checkpoint copies.

Run from the package root with installed Chrome and Playwright engines. The root tests use an isolated preview and fresh browser data. Never use production player records as test input.

```sh
npm ci
npx playwright install firefox webkit
npm run lint
npm run typecheck
npm run test
npm run simulate:balance
npm run build
EVIDENCE=1 REALTIME=1 npm run test:e2e
FIREFOX=1 npm run test:e2e
WEBKIT=1 npm run test:e2e
npm ls --all
npm audit --audit-level=high
```

For a nested rehearsal set ARENA_BASE=/reflex-arena/ on both the build and the test command, and pass `-- paths.spec.ts qr.spec.ts` to test:e2e. This verification used a separate working copy for the subpath. The production folder in the release serves the root.

## Results

Counts represent distinct cases per browser covered by full runs and targeted reruns on the release build. Repeats, debug probes and the isolated install check do not increase the pass counts.

| Gate | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: |
| Vitest, eight unit files | 63 | 0 | 0 |
| Balance lab | 1 | 0 | 0 |
| Chrome root including two optional rehearsals | 42 | 0 | 0 |
| Firefox root | 40 | 0 | 0 |
| WebKit root | 40 | 0 | 0 |
| Chrome subpath | 2 | 0 | 0 |

Lint, strict type checking, root and nested builds passed. The main JS output was 1,563.79 kB (450.72 kB gzip). Vite reported a large chunk and ignored two Lucide client directives. npm ls completed and npm audit reported zero known vulnerabilities at check time. An isolated npm ci --offline --no-audit using the local npm cache installed 166 packages, warned about unsupported ESLint 9 and install-script policy, and produced the same JS and CSS filenames. Its 39-case Chrome run passed using the fallback consecutive-build worker fixture. The old production fixture is kept outside the ZIP. Set BASELINE_DIR to a previous dist directory to reproduce a specific upgrade.

## Browser and data evidence

| Coverage | Observed checks |
| --- | --- |
| Player and audio | Launch, keyboard guide, optional feedback, replay, settings, high contrast, reduced motion, touch unlock, mute, separate music/effects, corrupted or unavailable audio, quiet admin and broadcast, countdown, streak, transitions, victory |
| Gameplay | Three rounds, ranked mouse, touch, keyboard grid play, corner geometry, practiced pause, Ghost Rival, PNG sizes, live scores, phone rotation, 20 resets with one canvas per active run |
| Analysis | Two offline finishes with six 200 ms hits each, expected 128 points, four meters, accessible reaction chart, alias history across navigation, no page or console errors in that test, fixed and adaptive scores isolated |
| Training | Nine controlled successes advance one level, a missed block reverses the change. Local progression survives navigation, no competitive finish appears |
| Tournament | Registration, late join, qualification, concurrent starts, attempt limits, focus interruption, abandoned station release, DNF restoration, final, no-show, disqualification, tie order, archive and offline restore. A dedicated test rejects a negative timestamp and duplicate finish in a synthetic journal, checks flags and verifies promotion across reload |
| Recovery | PIN locking, failed score writes followed by recovery, emergency handling or retry. Schema 1 rollback on invalid event, successful retry and two reloads. V1 export retained, V2 without timeline stays ranked, switching to V3 starts a separate table. A live legacy qualifier retained its results and accepted the next V2 finish in a unit fixture |
| Challenge | V2 compatibility, malformed link rejection, cross-input races, file rematch, isolation, QR decoding, V3 codec round trip in unit tests |
| Offline | First cache, player, admin and spectator refresh, worker waiting and activation, two caches reduced to one, saved rows and settings identical after upgrading a stored 2.2 build, 13 font/audio entries readable offline |

The final extended Chrome run passed 41 cases before the additional integrity case. The real-clock offline game took 99.525 s from countdown activation to rank display, including transitions. It was automated. No FPS or human latency measurement was made. Firefox passed all 40 cases in one final run. WebKit passed its 39-case rerun and the separate integrity case. The stricter analytics and adaptive scenarios passed twice each in Chrome and Firefox and once each in WebKit. The [lab report](GAME-BALANCE.md) covers the separate 11,000 simulations. Re-running it produced an identical JSON checksum.

## Defects found during verification

- A synthetic V1 archive inherited V2 metadata. Rebuilt that fixture without contradictory metadata. Mismatched versions remain rejected.
- A broad score text locator matched the collapsed profile as well as the headline. The assertion now checks the exact visible scale.
- Resizing briefly animated desktop navigation sizes beyond the phone edge. Limited transitions to colors, adjusted small-screen sizing and retained immediate width assertions.
- WebKit once missed the idle reset during concurrent runs. The revised test interacts with a mounted field, confirms the timeout restarts on typing and then checks expiry. Firefox missed a ring in a cross-input test and later failed to advance training when real dispatch time accumulated between virtual jumps. Tests now hold virtual time between actions, progress by exact slot lengths and allow render frames at activation. Gameplay thresholds stayed unchanged. An intermediate frozen-clock probe missed the first Chrome render before this correction.

## Accessibility and evidence boundaries

Reviewed rendered [before](screens/profile-3.1.png), [after](screens/profile.png), [desktop](screens/analysis-1440.png), [phone](screens/analysis-390.png) and [landscape](screens/analysis-844.png) captures. Scores and labels are readable independently of meter colors. Narrow screens stack the breakdown. The chart has an ordered text alternative. An additional offline Chrome probe on player, desk and spectator with reduced motion found a 3 px outline after Tab and zero visible buttons lacking both text and aria-label. No console error, uncaught page error or unhandled rejection appeared in that probe. These checks do not instrument every page of every test. A CSS review found high-contrast and reduced-motion paths and 46 px minimum button height, with compact phone navigation. No physical phone, screen reader, formal contrast certification, human cohort or external deployment was tested.

See [limitations](KNOWN-LIMITATIONS.md), [recovery](DATA-MIGRATION.md) and [workflow](jetbrains-workflow.md).
