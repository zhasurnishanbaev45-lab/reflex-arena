# Architecture

The project is a static, same-origin app. React owns navigation, forms, reports and the HUD. The canonical paths are /, /leaderboard and /admin. A new player moves through nickname and briefing before React mounts a single Phaser instance.

- src/game/engine.ts owns countdown → play → transition → play → transition → play → results. Practice can pause and resume. Cleanup moves the engine to reset. The engine accepts monotonic timestamps for frame and input events. Every input first advances deadlines so late events cannot earn credit. Skipped slots are accounted for even on slow frames.
- src/game/arena.ts maps pointer coordinates into the 600 × 480 logical board. The renderer and engine share Decision Storm dimensions in src/game/geometry.ts. Phaser uses one Canvas scene, reusable graphics and nine labels. The scene redraws when the board or HUD changes. Unmount removes listeners and destroys the game. A per-run RunCues instance tracks visible countdown digits, round starts and transitions. Accepted inputs trigger hit or miss cues immediately. Streak cues require an actual increase to a multiple of five.
- src/sound.ts creates one interactive Web Audio context on the first player gesture. It fetches and decodes the eight local files asynchronously. Each effect uses a fresh source and shares its decoded buffer. Up to eight voices play together at a maximum gain of 0.25 per voice. Menu music loops on a separate gain with a 250 ms fade in and 120 ms fade out. Both channels feed master mute. Unavailable clips are skipped without queuing late cues.
- The results screen plays victory once per ranked run when the score beats the fixed ghost or exceeds all prior scores in the same competition after saving. Zero alone never earns victory. Menu music stays off during play and results. The player page reads the old volume key as effects volume and stores music separately. Existing zero-volume profiles default to music off.
- src/scoring/index.ts contains deterministic generation, scoring, comparison and validation. Change the version before changing competitive rules. Keep an export before upgrading. Validation accepts v1 and v2 with the same point formula. Active views filter by rules version and exact competition before selecting personal bests or ranking players. The sorted attempts remain intact for recent finishes and exports.
- src/storage/index.ts opens IndexedDB once and inserts runs using a unique session ID. Duplicate IDs cannot overwrite earlier runs. Browser tabs receive BroadcastChannel and storage notifications with periodic refresh as a fallback. This simple implementation reads and sorts local records in memory. Benchmark large archives before multi-day operation.
- src/style.css defines tokens and responsive layout. Landscape.tsx draws a seeded skyline on mount and resize. Settings are local to the browser profile.
- cache.mjs enumerates production output, then generates a service worker with a per-build cache. Navigation uses the app shell. Static files use exact paths and ignore Vary because this origin serves only public immutable assets. Deploy on a dedicated origin with no personalized responses.

Ranked blur or hidden state discards the attempt. Practice suspends time. No server verifies local records, so operators should supervise the browser and control access to backups. Reset clears active play while preserving the database.

## Ghost Rival

The engine uses the existing frame and input clock. Before processing an input, it resolves every elapsed one-second boundary in order, including intervening missed waves. Each round's last sample closes its remaining opportunities first. An input arriving exactly at a sample boundary belongs to the following interval. No interval timer or replay scene is needed.

A completed ranked row adds an optional `timeline` array of 90 cumulative integer totals. Entry zero is the end of second one. The countdown and breaks contribute no entries. Penalties can make totals decrease. The sequence contains no input coordinates or target locations. Practice, abandoned runs and interrupted games produce no stored timeline. Each new run carries only its own samples.

The app picks the best ranked compatible record at countdown and keeps the choice fixed. `src/rival.ts` filters for the active competition, seed and version and checks length, bounds and round totals. Current-rule rows without recordings stay eligible for standings. A missing or malformed recording cannot become a ghost. Playback reads only the most recent completed second. Cyan tracks current points and violet tracks the recording, with a common display scale. The scoring code never reads the rival.

## Tournament state and presentation

- `src/heats.ts` includes the rules version even in the unnamed opening heat. Named heats and seed rotations extend it. The same key scopes generation, rankings and ghost selection. Operators can reload dated configurations from local preferences or restored record IDs.
- `src/Race.tsx` renders feedback above Phaser. Effects ignore pointer input. Motion preferences suppress animation while keeping feedback symbols visible.
- `src/Podium.tsx` renders the live spectator board. A completed run triggers a same-origin storage notification. The record banner appears only for a new leading score above the runner-up and expires after 6.5 seconds. Imports do not announce records.
- `src/card.ts` draws a 1500 × 900 PNG on a local canvas after the fonts load. Only the selected player's result is exported. The image does not contain the ghost timeline.
