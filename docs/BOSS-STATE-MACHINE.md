# TEMPEST CORE · schema 1

The pure change function in src/community/model.ts consumes state and a stamped action. UI code supplies timestamps and random IDs. Replay derives the same waves from the reservation ID, phase and rules. Time inside a run uses monotonic elapsed milliseconds. Staff configure attendance and HP, with no wall-clock expiry.

| From | Command and guard | To |
|---|---|---|
| Created | Start | Active |
| Active | Join with unused ID and empty station | Active with reserved seat |
| Active with seat | Matching finish, at least 51 s elapsed and replayable trace | Active or Victory |
| Active with seat | Matching recovery ID and reason | Active, no credit |
| Active | Pause between turns | Paused |
| Paused | Resume | Active |
| Active | Approve pending row with reason | Active or Victory |
| Active or Paused | Reject pending or reverse accepted with reason | Same state |
| Created, Active or Paused | Confirm emergency reset with reason and no seat | Archived unfinished |
| Victory | Reject outstanding pending entry with documented disposition | Victory |
| Victory | Archive after resolving queue | Archived |

All administrative changes wait for the seat to clear. A pending finish releases the seat. A victory blocks approvals, reversals and new play. Reject leftover pending entries with a precise reason such as “closed before review”. For an incorrect victory export the original journal, record the correction separately, archive and create a replacement event. Keep both records. No retrospective change to sealed HP. A reset preserves the unfinished record including any unresolved queue. Archived events are immutable. Express uses a separate always-active record with no boss health changes.

## Invariants

Initial integer HP ranges from 1 to 10,000,000. Only a validated finish or approval applies min(remaining HP, earned damage). Zero records a single finishing ID and end time. Reversal restores exactly that row's accepted amount once and preserves the original evidence. Replaying an identical finish or repeating a decision of the same type for the same ID has no additional effect. Conflicting finishes fail. Repeated lifecycle requests outside their source state fail without writing.

The credit step checks 70% and 30% in order using integer comparisons. Each crossing stores the phase and triggering row ID inside the same transaction. No transition timer or bonus. Phase I has intact shields. Phase II unlocks four-node sequences. Phase III returns to three-node recall and tightens the surge deadlines. A reversal can restore health above a threshold. Unlocked phases remain unlocked, preventing duplicate transitions or oscillation. The original phase on each seat and row stays fixed. Tournament and Express conditions are independent.
