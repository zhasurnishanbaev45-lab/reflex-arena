# Reflex Arena 3.4 RC · Premium Esports Experience

**One station, one boss, a whole queue of teammates.** Every visitor has 51 seconds to break shields, recall patterns and match signals. Accepted attacks drain TEMPEST CORE on a second screen. The next player inherits the damage and any new phase. Visitors can also play standalone Express, race a ghost in the original 90-second game or compete in a staffed tournament.

![Live spectator preview during an automated turn](docs/screens/34/feed1920.png)

**Watch the gold number, then the health bar.** Spectators see the current combo, hits, timer and proposed damage during a turn. The bar moves only when replay or operator approval confirms a contribution. A shield breach changes the challenge for the next visitor. A finishing strike triggers the shared victory reveal. The queue can follow a common goal even when the venue network drops.

[Join on mobile](docs/screens/34/join390.png) · [Touch combat](docs/screens/34/combat390.png) · [Confirmed result](docs/screens/34/confirmed1440.png) · [Overdrive](docs/screens/34/overdrive1920.png) · [Victory](docs/screens/34/victory1920.png)

These are automated production-build rehearsals with test aliases. No human event turnout is implied.

## Run the 3.4 candidate

Use a current browser with Web Locks on HTTPS or localhost. Back up every event and close all old tabs before upgrading. One player can occupy the station at a time across Standard, tournaments, Express and Community. An interrupted reservation stays visible to staff until recovery. A held review frees the seat. Use the same origin and browser profile for the desk, player and TV.

React and TypeScript render the booth. Vite splits out Phaser for full rounds. The worker caches both games, routes, fonts and recordings. IndexedDB preserves events and results. A separate BroadcastChannel carries the temporary combat preview.

[Three-minute demo](docs/DEMO-3.4.md) · [Architecture](docs/architecture.md) · [Station lock](docs/STATION-LOCK.md) · [Preview protocol](docs/SPECTATOR-PREVIEW.md) · [WebStorm findings](docs/jetbrains-workflow.md) · [Test report](docs/TESTING-REPORT-3.4.md) · [Measurements](docs/PERFORMANCE-3.4.md) · [Release checklist](docs/ACCEPTANCE-3.4.md) · [Human playtest](docs/PLAYTEST_PROTOCOL.md) · [Changes](CHANGELOG.md)

## Try the booth

1. Run `npm ci`, `npm run build` and `npm run preview`. Open [the station](http://localhost:4173/) and wait for Offline ready.
2. In [admin](http://localhost:4173/admin/) set a Booth PIN for public use. Expand **Community Battle**, choose attendance, review policy and health, then Create battle and Start battle. For an isolated demo use a disposable browser profile and low custom HP.
3. Move [the boss display](http://localhost:4173/leaderboard/?core) to a second monitor in the same browser profile. Use browser fullscreen. Lock admin. On the station select Community Battle, enter an alias and choose Attack core. Use 1–6, touch or mouse. Select Next player between turns.
4. Review pending entries, export private JSON and archive the victory. The operator can restore in a fresh profile. The TV is local. No accounts, external leaderboard or cross-device multiplayer.

[Booth acceptance](docs/BOOTH-OPERATIONS.md) · [Combat](docs/COMMUNITY-BATTLE.md) · [State transitions](docs/BOSS-STATE-MACHINE.md) · [Damage](docs/CONTRIBUTION-SCORING.md) · [Express](docs/EXPRESS-MODE.md) · [500 simulated events](docs/COMMUNITY-BALANCE.md) · [3.3 checks](docs/TESTING-REPORT-3.3.md) · [3.3 assessment](docs/JUDGE-REVIEW-3.3.md) · [JetBrains record](AI_SHOWCASE.md) · [Changes](docs/CHANGELOG-3.3.md)

## Full game and background

![Desktop attract screen](docs/home-1440.png)

[Phone screenshot](docs/home-390.png) · [Booth guide](docs/BOOTH-OPERATIONS.md) · [3.2 QA report](docs/TESTING-REPORT-3.2.md)

## Competitive Intelligence

New tournaments and fresh installations use [scoring V3](docs/SCORING-V3.md). Speed, accuracy, consistency and premature presses affect the score. V3 replays the recorded inputs before accepting competitive finishes. Existing events and saved V2 heats retain their rules. Choose **Heat scoring** in admin to start a separate table. See [upgrade and backup](docs/DATA-MIGRATION.md).

Open **Skill Profile** after a run to see timing, errors, discipline and a suggested next step. Compare recent finishes under **Alias history**. In Practice, turn on **Adaptive training** to change ring size every nine targets. Ranked games, tournaments and Friend Challenges stay fixed. [How the meters work](docs/SKILL-PROFILE.md) · [Phone example](docs/screens/analysis-390.png)

Run `npm run simulate:balance` for the [11,000-session synthetic comparison](docs/GAME-BALANCE.md). The results describe game performance only. Browser owners can fabricate play. Review flags at a supervised station and use the same hardware and controls. [Integrity](docs/ANTI-CHEAT.md) · [Limitations](docs/KNOWN-LIMITATIONS.md) · [Release changes](docs/CHANGELOG-3.2.md) · [Internal review](docs/JUDGE-REVIEW-3.2.md)

## Run a competition on one laptop

A visitor can race someone who left ten minutes ago. The second screen shows both scores as they change. At the end of qualification the operator freezes the table, moves the best players to a new shared schedule and hands the winner a championship card. Registration only needs a public alias. No account, backend or venue internet connection is needed after caching.

1. Open **Create tournament** in [admin](http://localhost:4173/admin). Choose the controls, attempts per player and number of final places. Open registration and add aliases. Start qualification.
2. Play at [the station](http://localhost:4173/) and keep [the broadcast](http://localhost:4173/leaderboard) on Auto in the same browser profile. Run one player at a time. Use the optional warmup or skip straight to the countdown.
3. Close qualification, resolve pending reviews, start the final and give each finalist one run. Resolve any final review, complete the event, export Tournament JSON and CSV, then archive. [Operator checklist and recovery](docs/BOOTH-OPERATIONS.md)
4. Choose any profile axis for its formula. Save a square, vertical or landscape PNG. Use **Challenge a friend** to save a challenge file. The other player selects **Open challenge** on their home screen. A public HTTPS installation also offers a link and QR for compact links. Imported races cannot enter competitive tables.

[Dashboard](docs/screens/dashboard.png) · [Finalists](docs/screens/lineup.png) · [Championship](docs/screens/championship.png) · [Profile](docs/screens/profile.png) · [Challenge](docs/screens/challenge.png) · [Player card](docs/screens/card.png)

![Championship card from an automated offline competition](docs/screens/champion-card.png)

## Race the last champion

The first ranked finish records a score every second. The next player races the best compatible recording, even after the previous visitor leaves. Cyan shows the player and violet shows the ghost. Only scores are replayed. Each player can save a local PNG with their rank and three-round breakdown.

![Ghost Rival during an automated offline rehearsal](docs/screens/live.png)

For standalone heats outside a tournament, in [admin](http://localhost:4173/admin) name a heat, select a control method and save. **Rotate seed** creates a fresh schedule and separate standings when saved. **Load a heat** brings back previous settings. On a second monitor, the [spectator display](http://localhost:4173/leaderboard) announces new records automatically.

The game matches Decision Storm clicks and taps to the visible shapes. Each nickname gets one Top 10 place per competition, ignoring capitalization. Recent finishes and exports keep repeat attempts.

**Upgrading from 2.2.** Keep the same browser profile, host, protocol and port. Existing heats, recordings and preferences stay in place. The new tournament store is separate. Back up heats and tournaments individually before upgrades. Unverified aliases can collide. Hardware and input delay affect scores. Use one supervised station for a fair contest.

**Upgrading from 2.0 or earlier.** Back up all JSON in admin and keep the original browser profile and origin. Rules v2 start fresh standings and Ghost Rival comparisons. Previous v1 runs remain in IndexedDB and admin exports. Loading an old heat reuses its settings under v2. If an older service worker is active, keep the server available for the update and reload again. Preserve your site data.

## Booth audio

Click or press a key on the player page to enable Web Audio. In Settings, set **Master volume** and adjust **Effects volume** and **Music volume** independently. Music starts at 15% for new profiles. Set it to zero for effects only. **Mute** silences both without changing the sliders. Admin and spectator windows stay silent.

The supplied menu loop fades out during the countdown. Recorded cues mark countdown digits, round starts, transitions, hit and miss feedback, and every fifth consecutive success. A ranked Ghost Rival win or a new positive competition record earns the victory cue. Audio is optional and never changes scoring.

When updating an existing booth, keep the preview available, close all arena windows between sessions and reopen to activate an installed update. Check for both sliders before disconnecting.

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

Progress, accuracy and reaction speed determine up to 1,000 points per round. Errors and misses reduce the score. [Read the formulas and tie rules](docs/SCORING-V3.md). The report includes an in-game tier, four skill meters, competition rank and nickname best.

## Prepare a booth

```sh
npm run build
npm run preview
```

- Open [the production preview](http://localhost:4173/). Wait for **Offline ready**. Reload with the network disabled before opening the booth. Use localhost or HTTPS and the same origin throughout. Opening index.html directly will fail.
- Open [booth controls](http://localhost:4173/admin) to set the event name, seed date, input configuration and practice availability. Save the configuration. Fullscreen is available from the header.
- Move [the spectator display](http://localhost:4173/leaderboard) to another monitor in the same browser profile. It updates automatically. Keep the player window focused.
- Export backups regularly. Cache and IndexedDB can be evicted or cleared. Scores stay on this browser. Separate devices, profiles and ports have separate records. Local storage and the optional convenience PIN are unsuitable for adversarial competition.

## Standard operating rules

Enable **Supervised booth** in admin and lock the controls before handing over the station. Personal mode leaves admin unlocked. Tournament attempts count from the accepted start request, including interrupted countdowns. The operator can restore a DNF with a reason. Registration can stay open through qualification. Resolve no-shows and withdrawals under Participants and decisions. See [recovery and moderation](docs/BOOTH-OPERATIONS.md).

Friend races accept mouse, touch and keyboard assistance independently of sender controls. Cross-input results are unranked and not directly comparable. Tournament sharing unlocks after that stage closes. Cards omit locked QR codes. Keep schedule-bearing operator backups private.

Application 3.4 supports V2 and V3. Back up heats and tournaments before upgrading. Close every old tab before reopening on the same origin and profile. Schema 1 event backups migrate automatically. Keep original files. See [manual acceptance](docs/manual-acceptance-3.1.md) and [defect matrix](docs/defects-3.1.md).

## Static hosting rehearsal

The default build serves the domain root. For GitHub Pages paths, use the following locally.

```sh
ARENA_BASE=/reflex-arena/ npm run build
ARENA_BASE=/reflex-arena/ npm run preview
```

Open /reflex-arena/, /reflex-arena/admin/ and /reflex-arena/leaderboard/ under the printed origin. Static directory indexes avoid server rewrites. Use the trailing slash for direct links. Keep sw.js revalidated. HTTPS links include the configured base and #race fragment. A path scopes the service worker, while storage and broadcast channels remain shared by origin. Use a dedicated origin for independent events. Run npm run build again to restore the root build.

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
| npm run simulate:community | Replay 500 synthetic events |
| npm run test:endurance | Check 100 accelerated Chrome handoffs |
| npm run format    | Format code and documentation with Prettier      |

Build first. Playwright starts its own isolated preview. For WebKit, run `npx playwright install webkit` once, then `WEBKIT=1 npm run test:e2e`. For Firefox use `npx playwright install firefox` and `FIREFOX=1 npm run test:e2e`. The default Chromium project uses installed Google Chrome. Run `EVIDENCE=1 REALTIME=1 npm run test:e2e` for Chrome screenshots and an offline wall-clock rehearsal. Screenshot tests write to docs. Include ENDURANCE=1 for 100 accelerated handoffs, CORE_SHOTS=1 for combat captures and PROFILE_CORE=1 for a short browser timing observation. See the 3.4 test report for upgrade and subpath commands.

## Project map

React and CSS handle screens and preferences. Phaser draws the gameplay canvas. Strict TypeScript separates the timing engine, scoring and IndexedDB adapter. Vite bundles fonts and code locally. The web manifest and generated service worker support offline launch. No runtime accounts, trackers or remote services are required.

[Architecture](docs/architecture.md) · [Student testing protocol](docs/user-testing.md) · [Submission draft](docs/hackathon-submission.md)

## License and credits

Original code, procedural landscapes, game graphics and emblem use the [MIT license](LICENSE). The eight local recordings come from the supplied [Reflex Arena audio kit](AUDIO_INTEGRATION.md). The wordmark uses Orbitron. Local fonts from Fontsource include [Orbitron](public/orbitron-license.txt) and [Space Grotesk](public/space-grotesk-license.txt) under the SIL Open Font License. Menu icons come from [Lucide](https://lucide.dev/license). Third-party packages retain their own licenses.
