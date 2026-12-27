# Watching Tempest Core

Open leaderboard/?core on the same origin, browser profile and storage partition. Keep both windows visible. The public window is silent. Browser fullscreen and an extended desktop are sufficient. There is no network transport.

## Two data paths

- The screen reads the alias, phase, HP, accepted totals, top five, recent credited turns and finisher from validated event snapshots. Commit notices invalidate the snapshot. A refresh, visibility change or poll recovers missed notices. The normal polling interval is ten seconds, two seconds without BroadcastChannel. Background throttling may extend these intervals.
- During a Community turn, Combat samples elapsed time and the latest replay metrics. It sends an initial snapshot and then at most one scheduled sample per 200 ms. There is no hit queue, retry log or telemetry database. Each packet replaces the previous one. The countdown uses performance.now. A combo counts consecutive completed waves, resets on a failed or missed wave and never multiplies a score. Preview damage uses the existing replay formula before review and remaining-HP capping.

## Wire contract

Channel `reflex-core-preview-1` carries a flat object with exactly twelve fields. Only the following version is recognized.

| Field | Requirement |
|---|---|
| version, type | 1, sample |
| battle, session | Active battle ID and exact persisted seat UUID. The latter identifies that turn's owner. IDs are at most 64 characters. |
| sequence | Integer 1–10000 strictly above the last accepted number for this subscription |
| sent | Epoch milliseconds, under 2400 ms old and at most 300 ms ahead |
| elapsed | Integer 0–50999 ms |
| hits, combo | Completed objectives 0–23 and streak 0–hits |
| damage | Integer 0–1500 |
| impact, pulse | hit, miss or idle and tap count 0–512 |

Only the latest sample and one expiry timer are retained. Visibility changes clear the display. Hidden receivers ignore packets. A new viewer starts at the next fresh sample. Session changes close the previous channel and reset sequence tracking. A missing signal returns to the reserved state until staff resolve the durable seat. Completion removes the seat, invalidating even a fresh late packet. Only a newly observed confirmed finisher triggers the TV celebration. A reload shows a static result. Without the channel there is still a committed display.

No message handler calls a store edit, changes a ranking or issues a victory. A hostile same-origin sender can spoof the temporary visual or suppress it with a high sequence. The bounds check provides display hygiene, not authentication. There is no raw input trace in this channel. The public nickname still appears on screen.
