# One playable turn per booth

A station is a storage partition on one origin, including its port. Use one current browser profile on localhost or HTTPS. URLs under different subdirectories on that origin share the gate. Independent profiles, separate computers and old clients cannot coordinate this way. Close all old tabs on upgrade. Browsers without Web Locks fail closed. A PIN limits casual access to controls. It cannot stop the profile owner from changing client code or data.

## Admission

1. The name form in main.tsx and both short games in community/Player.tsx allocate a random UUID for each attempt. The shared station.ts requests the exclusive Web Lock `reflex-play-station-1` with ifAvailable. The browser grants a single owner. Contenders get immediate feedback and must explicitly start again. The desk, registration forms, replays of evidence and TV do not claim a turn.
2. While holding the lock, read both IndexedDB stores for unresolved seats. Any seat, unreadable store or unverifiable staged heat blocks admission. Retry a staged heat before taking a new turn. The module-local owner in ownership.ts binds release to that UUID. A matching release settles the browser callback. Stale cleanup cannot settle a later owner's callback.
3. Tournament, Express and Community write the domain seat before mounting play. Domain reducers serialize edits in read/write transactions and match the stored attempt ID on finish or release. A rejected start unwinds the browser lock. If a write already succeeded when a tab disappeared, the seat stays occupied. Recovery takes the same exclusive lock before a forced release or occupied battle restore. Recheck staging at release. A busy desk indicator is advisory and can lag two seconds.
4. A normal finish keeps the lock through persistence. A failed domain finish can relinquish the browser lock because the unfinished database seat still fences every mode. Retry writes target only that seat. Reviewed results already have a durable row and free the station while adjudication continues. A pending review cannot subtract HP. Separate stores and localStorage do **not** commit atomically together.

## Interrupted turns

| Situation | Staff action |
|---|---|
| Live owner, including paused practice | Return to that window. No timeout or force-steal. Ranked focus loss ends a full turn. Competitive cup interruptions consume an attempt. Short timers continue from elapsed time when a delayed tab resumes. |
| Closed tab before full solo finish | The browser drops its lock. No score exists. Practice, friend and non-tournament starts leave no durable seat. |
| Unfinished cup or short turn | Check for staged evidence and reopen the player first. Preserve exports. Retry the saved finish. If no result exists, confirm a DNF for a cup or record a reason for a short release. No mid-run resume. |
| Standard heat save failure | Retry in place. Keep the window open. The key reflex-heat-finish-1 stores a recovery copy when possible. After tab loss, use Retry heat save in admin or launch again. The original ID, replay validation and content comparison protect retries. A conflict needs investigation. |
| Both storage layers fail | Stop intake. Export evidence from the running window before closing. No guarantee is possible for an uncommitted result lost from memory. Keep the damaged profile and restore trusted backups separately. |

A browser crash releases live locks at context destruction. On restart the database seats and any staged heat are checked again. There is no heartbeat deadline that a throttled tab can miss. A browser restoring a frozen history page reloads it. Close genuinely hung player windows only after checking for unsaved results.

## Reproduction

Build, then run `npm run test:e2e -- station.spec.ts`. In 3.3 start Practice and leave it open. Start Express from a second tab. Express reaches Shield Break. In 3.4 admission is refused until the first tab is closed. The test matrix also races each pair including identical modes. The Standard versus Tournament case uses Standard Practice because ranked registration routes to the active cup. The remaining Standard races use ranked heats. Ghost and Friend use the same full-game entry function. Their normal lifecycles have separate tests.
