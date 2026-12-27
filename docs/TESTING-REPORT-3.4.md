# Reflex Arena 3.4 RC · verification record

27 December 2026 · implementation d507f1e · local macOS 26.3.2 arm64 · Node 26.15.0 · npm 11.21.3 · Playwright using installed Google Chrome 159.0.8154.113, Firefox 162.0.1 and WebKit 27.2. All browser data came from disposable contexts. The screens show automated test input.

## Checkpoint and failure investigation

The starting tree was clean at d05d877. The branch checkpoint/3.3-before-3.4 and a separate source archive preserve that revision. No live player profile was opened. Before changes, lint, strict typing, production build, 83 unit cases and 47 Chrome cases including accelerated endurance passed. A new two-tab reproduction then failed against 3.3. After Practice started, the other tab displayed Pilot, Shield Break and 47 seconds remaining in Express. The new lock blocks the second start until the first owner exits.

Initial 3.4 runs found test setup issues. Four new tournament pairings in Chrome and WebKit dismissed the irreversible registration confirmation. The test now explicitly accepts the dialog. One Firefox Express race lost the submit element while Playwright was clicking because the first reservation already propagated. The test now synchronizes both contenders just before invoking the native lock method. It requires two requests, one mounted game and a refusal or seat notice. No scoring code or lock result is mocked. An export review also caught that a Standard emergency JSON object could not be loaded by the existing array importer. A fresh-profile restore assertion now covers that path.

## Reproduce

Run from the extracted source with dependencies installed. npm ci also succeeded offline with the local package cache. npm reported the ESLint 9 deprecation and install-script policy notices for esbuild and fsevents. The build worked without new script approvals.

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run simulate:balance
npm run simulate:community
npm run build
npm run test:e2e
WEBKIT=1 npm run test:e2e
FIREFOX=1 npm run test:e2e
ENDURANCE=1 EVIDENCE=1 CORE_SHOTS=1 npm run test:e2e
REALTIME=1 npm run test:e2e -- -g "two real Express|offline real-time"
PROFILE_CORE=1 npm run test:e2e -- performance.spec.ts
ARENA_BASE=/reflex-arena/ npm run build
ARENA_BASE=/reflex-arena/ npm run test:e2e -- station.spec.ts community.spec.ts review.spec.ts paths.spec.ts qr.spec.ts
```

Install the two Playwright engines if absent. The Chromium project selects Google Chrome. Use isolated build folders for simultaneous runs. Rebuild without ARENA_BASE afterwards. For a real upgrade, supply BASELINE_DIR pointing to a separately built 3.3 dist folder and MIGRATE33=1 to the root browser command. Without that fixture, the default fallback exercises consecutive builds and cannot establish a 3.3 upgrade. Browser evidence files are written under docs. The optional endurance test requires Chrome DevTools Protocol.

## Evidence and scope

- The upgrade started on the preserved 3.3 production build. It set music, saved a ranked heat and ghost, created a tournament draft and committed a two-lock battle turn. The old page kept control while the new worker waited. After old clients closed, only one cache remained. Offline reload preserved the saved heat, preferences, full tournament and battle records. The TV showed the earlier alias and all 13 cached font and audio resources returned bytes. The older tournament migration rollback test ran separately.
- The concurrency matrix exercises all ten unordered pairs with repetition. Separate tests cover owner mismatch, duplicate admission, seat recovery on tab close and reload, failed Standard save and recovery before Express, interrupted cup writes, staged battle retries, manual review, duplicate approvals and rejection. The TV test compares two windows, reloads a receiver, checks that a live combo does not move HP, refuses forced release during play and expires the signal on close. A second case commits a verified strike and sends a late packet. Unit tests reject stale, reordered, oversized and malformed samples.
- The offline battle case collected page exceptions and error-level console entries on the desk, player and TV. It traversed both phase boundaries, victory, refresh, PNG, archive and fresh restore. The original tournament, no-show, attempts, DNF, profile, practice, ghost, friend, QR, scoring and sound cases remain. Console monitoring was scoped to selected tests.
- Inspected the rendered home, join, combat, committed result, spectator and victory screens. Emulated portrait and landscape, keyboard actions, touch, mute and reduced-motion precedence are covered. The display geometry test checks both axes at 390×844, 1280×720, 1920×1080, 2560×1440 and 3840×2160. The combat flow also exercises 844×390 and 1440×900. Long names and different display scaling still need venue checks.
- The audio suite observes browser decodes and source starts and stops, offline unlock, menu loop, mute, legacy levels, cue overlap, missing clips and silent public screens. git diff against d05d877 shows no changes in public/audio, the scoring modules, community rules, tournament reducer or labs. No subjective sound quality or acoustic measurements were taken.
- Vite reported the existing large deferred Phaser chunk and ignored two Lucide client directives. npm ls succeeded. npm audit reported zero known vulnerabilities at check time. The dependency audit and heuristic archive scan do not certify security.

## Final outcomes

| Group | Passed | Unresolved failures | Skipped |
|---|---:|---:|---:|
| Unit | 87 | 0 | 0 |
| Individual simulation | 1 | 0 | 0 |
| Community simulation | 1 | 0 | 0 |
| Chrome root including optional cases | 66 | 0 | 0 |
| Firefox root | 61 | 0 | 0 |
| WebKit root | 61 | 0 | 0 |
| Chrome repository subpath | 22 | 0 | 0 |

Counts are by distinct scenario within each group. Engine and subpath coverage overlaps. Chrome root comprises 61 normal tests plus evidence, endurance, two Express turns in one case, full-game wall clock and a timing probe. The main Chrome run recorded 62 passes and one timeout while encoding a 3840×2160 screenshot under concurrent load. The exact live display test passed separately, including all five screenshot sizes, recovery and HP assertions. The two real-time cases and the timing probe passed separately. The release therefore required a retry. The final presentation-only correction changed the contributor label on the TV and PNG for a single participant. The offline battle test gained a singular-label assertion and was rerun on the three engines and the nested build. It is counted once per environment. The complete suites preceded that isolated wording change.

Lint, strict type checking, both builds, dependency listing, offline install and diff checks passed. No production deployment was attempted. See [measured results](PERFORMANCE-3.4.md), [WebStorm record](jetbrains-workflow.md), [current limitations](KNOWN-LIMITATIONS.md) and [acceptance](ACCEPTANCE-3.4.md). Physical event approval and human evidence remain open.
