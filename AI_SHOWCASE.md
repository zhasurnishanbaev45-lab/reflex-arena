# From a single finish to a shared event

Codex in JetBrains Air worked from clean 3.2 commit 06d0dbe. The original game measured individual runs. A booth queue needed a reason to follow the next turn. The new reducer ties each accepted replay to a shared opponent, and the next player inherits its phase.

## Demonstrate in three minutes

1. Use a clean rehearsal profile. Run the production preview. In admin create a 150 HP battle with Review all. Open the TV window, then disconnect networking. Use an alias and land at least four clean shield hits.
2. Show the held result beside unchanged HP. Review it with a reason. When enough damage is accepted the display marks both thresholds and credits only remaining HP. Reload the TV and export the private journal. Use the player PNG for the public record.
3. In WebStorm compare [the reducer](src/community/model.ts) with [the boundary tests](tests/unit/community.test.ts). Show the [original screen](docs/screens/33/before.png), [new screen](docs/home-1440.png), [offline victory](docs/screens/33/victory1920.png) and [synthetic calibration](docs/COMMUNITY-BALANCE.md).

## Observed development

Air's IDE Browser opened the local production home, exposed Offline ready and navigated to Express. The snapshot showed the short timing, alias form and isolated standings. Playwright caught a module-loading race after splitting Phaser. Moving the import to registration and gating launch restored countdown and interruption behavior. The original 1,563.79 kB script became a roughly 373 kB entry with a deferred Phaser scene. The cache still downloads both.

The [workflow](docs/jetbrains-workflow.md) and [test report](docs/TESTING-REPORT-3.3.md) distinguish executed checks, proposed owner actions and synthetic data. No live venue, independent agent review or external judging is claimed.

Local implementation commit `99ec73b` on `development/3.3`.

## 3.4 · race reproduction and inspection

The old Practice window could coexist with a live Express round in another tab. Codex reproduced it on d05d877, added browser-owned admission and tested the four-mode matrix. WebStorm inspected a temporary source copy and found a missing image alternative and an unnecessary local throw in main.tsx. See [inspection decisions](docs/jetbrains-workflow.md) and [browser evidence](docs/TESTING-REPORT-3.4.md).
