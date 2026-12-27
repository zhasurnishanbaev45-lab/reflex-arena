# 3.4 booth acceptance

Use the [test record](TESTING-REPORT-3.4.md), [measurements](PERFORMANCE-3.4.md) and [operator checklist](BOOTH-OPERATIONS.md) together. A local release candidate can be demonstrated while physical and human checks remain open. Do not authorize a prize booth from browser automation alone.

## Engineering checks

- [x] Preserve checkpoint d05d877, archived source and the previous release ZIP. No external publication.
- [x] No scoring or recorded asset changes. Locked dependencies, strict TypeScript, lint, Vitest, seeded labs and root and nested builds.
- [x] Admission covers full games and both short modes. A second owner cannot replace the first. Test stale release, blocked operator recovery, staged heat and duplicate finish.
- [x] Verify preview isolation, expiry, second viewer, reload, confirmed strike, rejection, victory, archive and restore.
- [x] Rehearse 100 accelerated turns, real-clock short and full games, keyboard, emulated touch, quiet TV, reduced motion and volume persistence.
- [x] Upgrade actual cached 3.3 data, including a cup draft, heat, preferences and credited battle. Test older schema rollback.
- [x] Review source in WebStorm, dependency status, diff and supplied recording preservation.

## Owner sign-off still needed

- [ ] Complete [15–30 volunteer tests](PLAYTEST_PROTOCOL.md). Record first-minute comprehension, enjoyment, spectator recognition, accessibility barriers and replays.
- [ ] Test the real PC, TV, scaling, seated and standing sightlines, phone orientation, keyboard focus, screen reader menus, sound level, mute and offline restart.
- [ ] Rehearse an entire shift and recover from an actual shutdown in a disposable profile. Check storage headroom, handoffs, wake lock and a spare backup at the end.
- [ ] Have two trained staff independently reproduce review, DNF, reversal, sealed victory correction and private restore. Agree on escalation procedures. Stop if any accepted score is missing or duplicated.

## Internal judging assessment

These are subjective readiness scores with equal weights. No official evaluation or comparison with untested submissions is implied.

| Dimension | /20 | Evidence and deduction |
|---|---:|---|
| Technology | 17 | Real upgrade, deterministic replay, isolated telemetry and concurrency cases. Same-profile trust and growing snapshots constrain scale. |
| Design | 16 | Three reactor silhouettes, large phase label, separate preview and final strike. Distance, contrast under venue lighting and motion comfort remain untested. |
| Potential impact | 13 | Shared progress gives waiting visitors a role. 375 simulated victories give tuning evidence. No human queue throughput or repeat-play evidence. |
| Quality of the idea | 17 | Each handoff changes a persistent boss and the next player can encounter a new objective. Individual reaction, memory and symbol tasks remain familiar. |
| Presentation | 16 | Actual screenshots, three-minute runbook, offline demo and inspection trail. No public booth footage or independent venue validation. |
| Total | 79 | Strong candidate for rehearsal. Prize prospects remain uncertain. |

Priority order is to run the actual two-screen setup, observe uncoached first-time players, then conduct an all-day storage and recovery test before adding more effects.
