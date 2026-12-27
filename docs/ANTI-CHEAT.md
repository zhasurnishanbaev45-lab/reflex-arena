# Local integrity and operator decisions

**VALID** indicates a completed run without review signals. A profile label alone confers no ranking rights. **FLAGGED** marks plausible input for review. Open heats remain informal. For staffed prizes use the tournament workflow below. Check the tournament desk, confirm controls and observe another attempt if event policy permits. Neither a particular speed nor a flag proves cheating.

Review signals are at least eight successful rings with at most two distinct millisecond times, at least five hits below 40 ms, or at least 100 errors and premature actions combined in any round. These heuristics identify repetitive or unusually dense input. Clock quantization, assistive inputs and chance can trigger them. They are not limits on human performance.

**Incomplete** tournament starts consume attempts. A focus interruption, quit/reset or operator release records a DNF reason. After a crash release the abandoned seat and record any authorized restoration reason. Practice can pause. A failed tournament write keeps the seat reserved for recovery. An identical retry by result ID is idempotent. A conflicting finish, wrong seat, stage or seed fails. Standalone aborted runs have no competitive row.

**Invalid** submissions are refused. Failed imports return an error without storing the suspect payload as history. A malformed payload is not a permanent operator incident log. Previously stored legacy results have no event proof.

## V3 replay

Pointer coordinates use the 600 × 480 playfield. Resize rescales input. Key repeat is ignored. Live targets are consumed once. Preview and locked recall presses reset the streak and add false starts. After 4,096 captured play inputs, further presses cannot earn points. A record contains ordered tuples of round, elapsed whole milliseconds, x, y and key index (−1 for pointer). Equal milliseconds are allowed in recorded order. Replay checks bounds, control policy and seed format, regenerates seeded targets, recalculates statistics and checks all 90 cumulative samples. The result validator independently checks totals, round points, accuracy and median. The tournament reducer checks the reservation and exact competition before inclusion. JSON restore rebuilds the event from the journal.

Use a supervised station. Device delay, display refresh and scheduling still matter. The local PIN discourages casual changes. A browser owner can replace scripts or storage, fabricate a consistent replay, relabel an alias or automate input. Verification cannot authenticate the person or their hardware. Friend codes carry summary scores and a checksum for copying errors only. They never enter ranked storage. Keep backups private because they contain alias, timing, playfield coordinates, key indices and schedules. No biometric, camera or external analysis service is used.

## 3.3 supervised prizes

A valid replay is eligible unless flagged. Flagged attempts remain visible provisionally. The desk shows cleared standings separately when there are unresolved eligible rows. Qualification may close provisionally. Staff must resolve flagged eligible rows before starting finals and before confirming winners. Rejection filters the row from standings, promotes the next eligible result and leaves the original attempt consumed. Approvals and rejections are final, require a reason and retain the full result and journal timestamp. Participant disqualification and no-show rulings remain separate. A rejected sole final can leave no winner. Export the journal for audit.

Restoring older events replays their original lifecycle. A previously completed unresolved event is historical. It cannot issue a champion card or official ceremony until clear. A legacy final underway can approve a previously flagged qualifier. Stop the event if a rejection would change an already frozen lineup. Rehearse in a clean profile before using old backups.

## Core-1 and Express-1

Invalid traces throw before a row is written. Interrupted reservations require recovery. Pending means four or more timed successes below 60 ms, eight or more timed successes with at most two distinct delays, or at least 80 inputs. Emergency evidence and the optional Review all policy also hold finishes. A pending entry gives zero HP credit and no Express place. Review with the player and station staff. Approval applies replayed damage once while the event is active. Rejection keeps the evidence. Reversal restores HP before victory. See [corrections](BOSS-STATE-MACHINE.md).

Neither review nor replay establishes identity. A determined browser owner can forge a valid-looking schedule or change code. Keep the station supervised, use the same hardware, lock admin, and do not award prizes from informal heats, role names or community damage.
