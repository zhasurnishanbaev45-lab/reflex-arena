# Reflex Arena 2.2

Cloud9 x JetBrains · Sky's The Limit Hackathon 2026 · Category 3 — Event Mini Game

**90 seconds. Three challenges. One champion.**

Visitors race a previous player’s recorded score through three 30-second challenges on a single offline event station.

- Repository — [Reflex Arena on GitHub](https://github.com/zhasurnishanbaev45-lab/reflex-arena)
- Live demo — [add HTTPS URL]
- Video — [add recording URL]
- Actual interface captures — [desktop](home-1440.png) and [phone](home-390.png)
- Automated evidence — [test report](testing-report.md)
- Student feedback — [add genuine anonymous results after testing]
- JetBrains evidence — [development workflow](jetbrains-workflow.md)

## Inspiration

At a crowded event, a visitor needs to understand the game quickly, finish before the line backs up and leave with a score worth challenging. A booth operator needs to run the next round even if connectivity drops. Those constraints led to three short activities on a single machine.

## What it does

Players choose an alias and race through Signal Rush, Pattern Recall and Decision Storm. Ghost Rival brings back the strongest compatible recorded run. The gap updates as the player scores and the recording advances. Each finisher can take away a PNG with their rank, score and round breakdown. The report shows where points came from. A companion window lets spectators follow the leader and recent finishes. Practice keeps warmups separate.

## How it was built

React handles the booth interface. A Phaser scene renders geometric challenges. A TypeScript engine keeps frame timing and scoring independent, letting automated tests replay the same schedules. IndexedDB stores ranked sessions and BroadcastChannel announces changes. Production assets include seven recorded WAV cues and a looping MP3 menu track. All eight are precached locally. A ranked run adds 90 score samples to the same local record. Sampling uses the active clock so transitions never give either side extra progress.

## Technical challenges and lessons

A keyboard test caught a boundary bug where an expired memory grid could count as nine decision misses. Resolving the round deadline before generating the next grid fixed it. A regression test now checks the stored score and all 45 decision opportunities.

The game must handle a click on the same frame a target expires. Advancing the clock before scoring makes that boundary testable. An offline browser test also exposed a cache lookup problem with varying request headers. Matching the static asset URLs independently of those headers fixed offline reload on the dedicated app origin. Selecting the same backup twice revealed a file input reset problem, now covered by a restore test.

## Accomplishments and next steps

Operators can rotate seeds, reopen heats and announce records live. Each nickname holds one competitive place per heat. The app retains earlier rules in backups and selects ghosts from compatible recordings. Next, measure briefing clarity with student volunteers, test on the intended booth hardware and investigate accessible alternatives for the precision round. Only consider networked competition if event organizers need more than one station.

## Methodology

Three 30-second rounds offer 1,000 points each. Ranked play fixes the seed and segregates control schemes. Correct progress, accuracy, speed in Signal Rush, errors and misses determine the result. Rankings describe observed gameplay. Device and input latency affect reported timing. See [scoring details](scoring-methodology.md).

## Technology

Strict TypeScript, Vite, React, Phaser, CSS, Canvas, Web Audio, IndexedDB, LocalStorage, BroadcastChannel, service workers, Web App Manifest, Vitest, Playwright, ESLint and Prettier.

## Three-minute demo script

Before filming, complete a real ranked run in a dedicated demo heat. Keep its settings fixed and open /leaderboard in a second window on the same computer. Use public aliases. Record actual scores and let the comparison play out regardless of who wins.

| Video time | Picture and narration                                                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 0:00–0:12  | Show the first player's recorded finish and the next visitor. “The last champion has left the booth. Can the next visitor beat their run?”     |
| 0:12–0:24  | Enter the next alias, show the three visual cues and start the countdown. “Cyan is me. Violet is the strongest recording from this heat.”      |
| 0:24–0:54  | Play Signal Rush. “Hit the rings and skip the crosses. The windows get shorter.” Call out the actual lead or deficit as it changes.            |
| 0:54–0:57  | Show the break and the frozen comparison. “Only active seconds count.”                                                                         |
| 0:57–1:27  | Play Pattern Recall. “Watch the glow, then repeat the sequence. A correct answer adds a tile.”                                                 |
| 1:27–1:30  | Show the transition. “Now we switch to shapes.”                                                                                                |
| 1:30–2:00  | Play Decision Storm. “Three matches per wave. The next rule appears before the shapes.” Show the remaining count falling.                      |
| 2:00–2:18  | Read the real result, final gap and tip. Save the PNG and show the matching rank on the second display. Show the record banner only if earned. |
| 2:18–2:35  | Choose Next player. Show the operator switching heats and restoring the previous standings.                                                    |
| 2:35–2:48  | Disable networking and reload the game. “Scores, cards and assets stay on this computer.”                                                      |
| 2:48–2:57  | Show the sampling function and a genuine test run. Use actual IDE evidence only if recorded.                                                   |
| 2:57–3:00  | Return to the title. “Who’s next?”                                                                                                             |

## Deployment and operation

Run npm ci and npm run build. Publish dist at the root of a dedicated HTTPS host with fallback to index.html for /admin and /leaderboard. For local use run npm run preview and keep the localhost origin consistent. Wait for Offline ready. In /admin select the event, date and controls. Move /leaderboard into a second window on the same computer and browser profile. Keep the player window focused during play and export at the close of the event. Follow the [booth checklist](booth-operations.md).
