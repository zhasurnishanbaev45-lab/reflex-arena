# 3.2.0 RC · Competitive Intelligence

The candidate retains the three challenges, audio kit, Ghost Rival playback, local competition lifecycle and offline deployment. No server dependency or external deployment was added.

| Area | Changed files and behavior |
| --- | --- |
| Competition | src/scoring/index.ts, v3.ts and proof.ts, src/heats.ts, rival.ts, challenge.ts, storage/index.ts and event/model.ts implement rule selection, replay validation and isolated history |
| Gameplay | src/game/engine.ts, arena.ts and training.ts handle scheduling, premature presses and opt-in practice adjustments |
| Results | src/Analysis.tsx, profile.ts, ProfileView.tsx, trainingHistory.ts, card.ts and Challenges.tsx show profile details, local progress and versioned sharing |
| Integration | src/main.tsx, Panels.tsx, event/Desk.tsx, edition.css and style.css connect controls, review flags, interruptions, score settings and mobile layout |
| Verification | tests/unit/event.test.ts and intelligence.test.ts, tests/e2e/booth.spec.ts, challenge.spec.ts, intelligence.spec.ts and upgrade.spec.ts cover legacy and new behavior |
| Build and evidence | package.json, package-lock.json, tsconfig.json, lab/balance.test.ts, README, AI_WORKFLOW, docs and captured screenshots |

[3.1 profile](screens/profile-3.1.png) · [3.2 tournament profile](screens/profile.png) · [Expanded desktop](screens/analysis-1440.png) · [Portrait](screens/analysis-390.png) · [Landscape](screens/analysis-844.png)

Examples show different automated sessions. They illustrate the interface. Their point totals cannot be used to estimate improvement across releases.

[Scoring](SCORING-V3.md) · [Simulation](GAME-BALANCE.md) · [Report](TESTING-REPORT-3.2.md) · [Upgrade](DATA-MIGRATION.md) · [Limitations](KNOWN-LIMITATIONS.md)
