# Reflex Arena 2.0 verification report

Run locally on macOS on 26 December 2026 with Node 26.15.0 and npm 11.21.3. Browser tests used isolated Playwright profiles, the installed Chrome channel and Playwright WebKit. All scores generated during testing belong to automated test sessions.

| Command                   | Observed result                            |
| ------------------------- | ------------------------------------------ |
| npm run lint              | Passed                                     |
| npm run typecheck         | Passed                                     |
| npm run test              | 19 of 19 Vitest tests passed               |
| npm run build             | Passed, including offline cache generation |
| npm run test:e2e          | 10 of 10 Chrome tests passed               |
| WEBKIT=1 npm run test:e2e | 10 of 10 WebKit tests passed               |

The production build emitted warnings for ignored Lucide client directives and a JavaScript chunk larger than 500 kB. The bundle includes Phaser and is precached.

Before editing the source, lint, type checking, 13 unit tests and 8 Chrome browser tests passed. An archive of the previous source and build was verified. The output directory for the final WebKit run was test-results/webkit. The normal-speed rehearsal used test-results/rehearsal.

## Upgrade coverage

- Compared timelines under different frame intervals, across transition gaps and at late click boundaries. Checked that the sample count is 90, the final value equals the score, and incompatible, partial and legacy recordings cannot play as ghosts.
- Completed ten accelerated offline ranked sessions per engine. The first run interacted with rendered targets, the next raced that recording, and a returning nickname received a personal-best comparison. Verified a new record announcement and both live and persisted data. The downloaded PNG passed signature and width checks.
- Inspected the full ten-row spectator board at 1280 × 720, 1440 × 900 and 1920 × 1080. Both engines checked viewport fit. Reviewed the rivalry screen at 390 × 844 and desktop size. See the [automated rivalry run](ghost-rival.png), [test leaderboard](spectator.png) and [exported test card](card.png). Test aliases and scores represent automated runs only.
- Removed the optional timeline from an exported test record to reproduce a 1.0 backup. Verified that restoring it preserved the score and that switching to another heat, rotating the seed and returning restored the right board without inventing a rival.

## Coverage

- Unit tests cover score limits, perfect and silent runs, errors, misses, speed tradeoffs, invalid numbers, duplicate input, median and nickname validation, seeded schedules, timing boundaries, pause, reset, record validation and tie ordering.
- The offline test waited for service worker control, disabled networking, reloaded, hit a rendered ring, advanced through all three rounds with a controlled clock and checked the saved rank. A second page received the result live and retained it after reload. The test exported JSON, canceled a clear, checked duplicate import, confirmed clearing in an isolated profile and restored the backup.
- Separate tests exercised pause, replay, practice exclusion, invalid names, focus loss, accessibility preferences, idle reset, admin configuration, keyboard sequence completion, correct shape selection and simulated tablet touch.
- Each browser ran 20 consecutive starts and quits with a single canvas per active run and no observed page errors. This is a lifecycle regression check, not a heap profile.
- Reviewed actual captures at [1440 × 900](home-1440.png) and [390 × 844](home-390.png). The tablet test used 820 × 1024. Captures from the unattended real-time run show [Signal Rush](round-0.png), [Pattern Recall](round-1.png) and [Decision Storm](round-2.png).

## Issues found and resolved

The initial upgrade could recreate memory tiles at the deadline and incorrectly count them as misses in Decision Storm. The keyboard test caught the error. The engine now exits before pattern generation at the deadline. The additional unit test checks 187 points for one sequence and three first-wave matches, 45 total opportunities and record validity.

During the 1.0 build, initial offline reload failed to retrieve JavaScript and CSS. The worker now ignores varying headers for precached static assets. The file picker now clears its selection after reading so the same backup can be restored twice. Both regression cases passed.

## Remaining field checks

Run on the actual event computer, display and input hardware. Check physical Safari, sound levels, fullscreen on the extended display, readability at spectator distance, long-duration memory use and storage capacity. WebKit automation does not establish results for the Safari application or a physical tablet. University volunteer testing and IDE evidence remain uncollected.

## Real-clock offline rehearsal

`REALTIME=1 npm run test:e2e -- realtime.spec.ts` passed in Chrome. With the network disabled and no simulated clock or gameplay inputs, the measured interval from initiating the countdown until Playwright observed the saved rank was 99.332 seconds. The scheduled duration is 90 active seconds plus three seconds of countdown and two three-second transitions. The measured interval includes browser automation and rendering overhead. The unattended run earned zero points as expected.
