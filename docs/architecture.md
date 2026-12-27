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
- `src/card.ts` waits for local fonts and produces Classic 1500 × 900, Square 1080 × 1080, Vertical 1080 × 1920 and Landscape 1920 × 1080 PNGs. When available a QR embeds a public challenge, including the score timeline. Share only with the player's agreement.

## 3.0 data boundaries

The existing heat database and settings remain in place. `event/model.ts` defines a schema-2 state machine with a schema-1 adapter. `event/store.ts` serializes roster, stage, reservation and result changes in read/write transactions on the separate IndexedDB database `reflex-live`. An event contains its frozen settings, roster, optional seat, qualification attempts and final attempts. A finish must match the current reservation ID and registered spelling, pass result validation and supply a compatible timeline. Only one event may be active. Restoration reconstructs legal transitions and checks results before inserting. The archive retains both stages. Browser storage is local and finite. Reading whole events is intended for booth-scale competitions.

`event/Desk.tsx` handles operator actions. `event/Live.tsx` sends transient match snapshots via BroadcastChannel. Subscribers request current state on mount and visibility changes. Sequence numbers reject repeated frames within a match. Stop signals clear the matching ID. Heartbeats run every 750 ms and an unrefreshed frame expires after 2.8 s. Tournament displays require a matching station reservation. A crash can leave a reservation for the operator to release. Background timer throttling may delay updates. Without BroadcastChannel use the persisted tables between finishes.

`challenge.ts` encodes RA1 with a UTF-8 base64url header (rules, seed, alias, controls, three scores and total), 90 two-character samples and an eight-digit hexadecimal FNV-1a checksum. The parser limits tokens to 1,600 characters, checks versions, names, controls, seed length, sums, per-round bounds and endpoints. The checksum catches accidental corruption. Anyone can recompute it. Friend runs bypass both ranked write paths. Keep personal information out of aliases and heat names, which can appear in shared data. The current HTTPS origin supplies the link with a #race fragment. Localhost uses file transfer. QR generation is local with a conservative 600-character link limit. The host must actually be reachable by the recipient.

`profile.ts` derives optional metrics and history from compatible runs. `Playtest.tsx` stores consenting Practice totals under reflex-study-v1 without individual records. No analytics requests leave the station.

Each production build creates a distinct cache. Installation fetches the entire manifest with reload semantics. Activation waits for old clients to close, removes only recognized old arena cache names and claims new clients. This leaves IndexedDB and preferences untouched. A failed installation leaves the previous worker available. Keep the origin dedicated and publish a complete build together.

## 3.1 changes to event persistence

The reflex-live version 2 upgrade uses a version-change transaction to replay schema 1 records and retain any occupied station. A rejected record aborts the upgrade. Old exports have no abandoned-attempt history, so no historical DNFs are inferred. Heat data and preferences keep their existing stores.

The schema 2 cup stores an action journal and current projection. The reducer assigns event-local IDs in registration order, checks eligibility and serializes one started seat per event. Reservations count before mounting Phaser. Release records a DNF. A restore annotates that DNF. Backup import replays the journal and requires the serialized projection to match. Use unmodified exports. The journal duplicates score payloads, increasing storage requirements.

The client stages a generated result under arena-pending- plus the attempt ID in localStorage before committing it in IndexedDB. Only the matching seat may finish. Repeating the same result ID and content is idempotent. On player reload the active seat selects its pending entry. The emergency file omits schedule fields, which the operator reconstructs from the reserved stage. Storage exhaustion can defeat both writes.

The sender input stays in RA1. A friend run uses Any locally while preserving seed and timeline. The codec checks the tournament stage before creating a token. Active stages omit card QR and public JSON. Operator exports remain sensitive. The service worker uses base-specific cache names and handles only known assets and navigation routes. Static admin and leaderboard directories support direct requests without a rewrite.


## 3.2 extension

The prior rules remain available for historical competitions. New events use [V3](SCORING-V3.md). The engine captures round-local inputs. The replay module regenerates a fixed game on validation. Practice alone can adapt through game/training.ts. See [profile calculations](SKILL-PROFILE.md), [local integrity](ANTI-CHEAT.md) and [migration](DATA-MIGRATION.md).

## 3.3

The standard React game component moved into Game.tsx. The name and briefing screens load it on demand and gate the launch button on module readiness. The generated service worker enumerates the entire dist tree, including the Phaser chunk. The existing scoring modules remain unchanged.

Community and Express share community/Player.tsx and combat.ts. The pure replay consumes numbered input events. model.ts owns health and audit decisions. store.ts serializes short sessions, publishes invalidation notifications and rechecks persisted projections. Display.tsx renders SVG, TV and the PNG renderer. Desk.tsx mounts inside the existing admin unlock boundary. samples.ts and Progress.tsx group local summaries when opened. See [battle model](BOSS-STATE-MACHINE.md) and [recovery](DATA-MIGRATION.md).

## 3.4 · admission and display

React and TypeScript run in a Vite static build with a deferred Phaser game. Full games and the short React combat view converge on [one admission function](STATION-LOCK.md). It serializes play and sensitive recovery through a browser lock, then checks the two domain stores and staged heat. A completed turn is validated by its existing rules. Each domain retains its own commit boundary. The service worker still precaches all built chunks and audio.

The [display feed](SPECTATOR-PREVIEW.md) is a separate BroadcastChannel. A ref holds the latest metrics while the elapsed-time loop handles presentation. The SVG reactor and contributor derivations are memoized. Incoming samples never invalidate the database. Only the stored finisher can cause the victory transition. A CSS-only shake option displaces the reactor by up to two pixels and leaves node geometry alone. Reduced motion overrides the option.
