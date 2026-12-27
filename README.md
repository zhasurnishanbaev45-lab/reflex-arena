# Reflex Arena 2.2

**90 seconds. Three challenges. One champion.**

A 90-second offline esports mini-game with Ghost Rival, designed for event booths. Players get a short run with a public score. Operators can run a competition on one laptop and keep the crowd informed even if venue Wi-Fi fails.

![Desktop attract screen](docs/home-1440.png)

[Phone screenshot](docs/home-390.png) · [Booth guide](docs/booth-operations.md) · [QA report](docs/testing-report.md)

## Race the last champion

The first ranked finish records a score every second. The next player races the best compatible recording, even after the previous visitor leaves. Cyan shows the player and violet shows the ghost. Only scores are replayed. Each player can save a local PNG with their rank and three-round breakdown.

![Ghost Rival during an automated offline rehearsal](docs/ghost-rival.png)

In [admin](http://localhost:4173/admin) name a heat, select a control method and save. **Rotate seed** creates a fresh schedule and separate standings when saved. **Load a heat** brings back previous settings. On a second monitor, the [spectator display](http://localhost:4173/leaderboard) announces new records automatically.

Version 2.2 retains the 2.1 ranked rules and existing records. It matches Decision Storm clicks and taps to the visible shapes. Each nickname gets one Top 10 place per competition, ignoring capitalization. Recent finishes and exports keep repeat attempts.

**Upgrading from 2.0 or earlier.** Back up all JSON in admin and keep the original browser profile and origin. Rules v2 start fresh standings and Ghost Rival comparisons. Previous v1 runs remain in IndexedDB and admin exports. Loading an old heat reuses its settings under v2. If an older service worker is active, keep the server available for the update and reload again. Preserve your site data.

## Audio in 2.2

Click or press a key on the player page to enable Web Audio. In Settings, adjust **Effects volume** and **Music volume** independently. Music starts at 15% for new profiles. Set it to zero for effects only. **Mute** silences both without changing the sliders. Admin and spectator windows stay silent.

The supplied menu loop fades out during the countdown. Recorded cues mark countdown digits, round starts, transitions, hit and miss feedback, and every fifth consecutive success. A ranked Ghost Rival win or a new positive competition record earns the victory cue. Audio is optional and never changes scoring.

When updating an existing booth, keep the preview available and reload to activate the new offline cache. Check for both sliders before disconnecting.

## Start on a Mac

Use a recent Node.js LTS release such as 24, npm and a current browser. Install Node from [nodejs.org](https://nodejs.org/) if needed. In Terminal type `cd `, drag the project folder into the window and press Return. Run these commands from that folder.

```sh
npm ci
npm run dev
```

Open the local URL printed in Terminal, normally [localhost on port 5173](http://localhost:5173/). Keep the terminal open and press Control-C to stop. Development has no service worker.

For WebStorm, open this folder containing package.json. Choose your local Node runtime and npm in the IDE settings. Use the built-in terminal for npm ci. Click the run icon beside dev in package.json. Run tests the same way. See [the WebStorm workflow record](docs/jetbrains-workflow.md) for recording actual usage.

## Play

Choose **Start game**, enter a public nickname and select Ranked or Practice. Read the three instructions, then start the countdown.

1. **Signal Rush** — hit cyan rings and avoid crosses.
2. **Pattern Recall** — watch the numbered tiles and repeat the sequence.
3. **Decision Storm** — select all matching shapes before each wave ends.

Each round lasts 30 seconds. Ranked uses one input configuration per leaderboard. Practice accepts mouse or touch and keyboard digits 1–9 in the last two rounds. A ranked run ends if its window loses focus. Practice can pause. Quit discards the active run.

Progress, accuracy and reaction speed determine up to 1,000 points per round. Errors and misses reduce the score. [Read the formulas and tie rules](docs/scoring-methodology.md). The report includes an in-game tier, radar chart, competition rank and nickname best.

## Prepare a booth

```sh
npm run build
npm run preview
```

- Open [the production preview](http://localhost:4173/). Wait for **Offline ready**. Reload with the network disabled before opening the booth. Use localhost or HTTPS and the same origin throughout. Opening index.html directly will fail.
- Open [booth controls](http://localhost:4173/admin) to set the event name, seed date, input configuration and practice availability. Save the configuration. Fullscreen is available from the header.
- Move [the spectator display](http://localhost:4173/leaderboard) to another monitor in the same browser profile. It updates automatically. Keep the player window focused.
- Export backups regularly. Cache and IndexedDB can be evicted or cleared. Scores stay on this browser. Separate devices, profiles and ports have separate records. Local storage and the optional convenience PIN are unsuitable for adversarial competition.

For hosting, upload the contents of dist to the root of a dedicated HTTPS static site. Rewrite /admin and /leaderboard to /index.html. Serve sw.js with revalidation. Use the preview server for local rehearsals.

## Development and checks

| Command           | Purpose                                          |
| ----------------- | ------------------------------------------------ |
| npm run dev       | Start Vite with hot reload                       |
| npm run lint      | ESLint on source and tests                       |
| npm run typecheck | Strict TypeScript check                          |
| npm run test      | Vitest unit suite                                |
| npm run build     | Type-check, bundle and generate the cache worker |
| npm run preview   | Serve the latest build locally                   |
| npm run test:e2e  | Playwright against dist using installed Chrome   |
| npm run format    | Format code and documentation with Prettier      |

Build first and stop any unrelated server on port 4173 before browser tests. For WebKit, run `npx playwright install webkit` once, then `WEBKIT=1 npm run test:e2e`. Screenshot tests update the two home images in docs.

## Project map

React and CSS handle screens and preferences. Phaser draws the gameplay canvas. Strict TypeScript separates the timing engine, scoring and IndexedDB adapter. Vite bundles fonts and code locally. The web manifest and generated service worker support offline launch. No runtime accounts, trackers or remote services are required.

[Architecture](docs/architecture.md) · [Student testing protocol](docs/user-testing.md) · [Submission draft](docs/hackathon-submission.md)

## License and credits

Original code, procedural landscapes, game graphics and emblem use the [MIT license](LICENSE). The eight local recordings come from the supplied [Reflex Arena audio kit](AUDIO_INTEGRATION.md). The wordmark uses Orbitron. Local fonts from Fontsource include [Orbitron](public/orbitron-license.txt) and [Space Grotesk](public/space-grotesk-license.txt) under the SIL Open Font License. Menu icons come from [Lucide](https://lucide.dev/license). Third-party packages retain their own licenses.
