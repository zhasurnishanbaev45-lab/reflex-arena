# Competition rules · v2

Every ranked player in the same configuration sees the same signal and decision schedules. Memory sequences follow the same seeded stream and grow with successful attempts. The visible event name, seed date, input configuration, heat, rotation and scoring version form the competition identifier and seed. A blank date follows local calendar days. Practice uses a fresh seed and skips persistence.

For each round, calculate accuracy A as successes divided by successes plus errors plus missed opportunities. No responses earn zero. Calculate completion C and speed S as fractions capped at 1.

| Round          | C                                 | S                                                             | Error cost |
| -------------- | --------------------------------- | ------------------------------------------------------------- | ---------- |
| Signal Rush    | Rings hit / 36                    | Mean of max(0, min(1, (900 − latency in ms) / 650)) over hits | 12         |
| Pattern Recall | Tiles in completed sequences / 25 | 1                                                             | 35         |
| Decision Storm | Correct shapes / 45               | 1                                                             | 12         |

Round points equal C × (550 + 250 × A + 200 × S) minus error costs and 3 per missed opportunity. Round to nearest integer and clamp to 0–1,000. Sum the three scores for a maximum of 3,000. The timed memory and decision rounds reward throughput within a fixed time instead of a separate latency bonus.

- Each ring expires after 930, 830 or 740 ms, with 12 of each lifetime. Incorrect selections including empty space cost points. Waiting loses opportunities. A hit removes its target immediately.
- Memory accuracy counts whole sequences. One wrong tile ends the attempt. The next starts after 500 ms. Input during playback is ignored. An unfinished final sequence earns nothing and is excluded from attempts. Five successful sequences of lengths 3 through 7 reach 25 tiles.
- Decision Storm presents 15 waves with three matches each. The first 650 ms of waves 1, 6 and 11 introduce the next rule. Switch statistics count hits in those three waves. Missed matches count at wave expiry. Mouse and touch use the same 600 × 480 coordinates. The six-unit outline counts. Circle radius including stroke is 52 and square half-width is 46. Triangle vertices relative to center are (0, −53), (−48, 39) and (48, 39), with each edge extended outward by three units. Empty space costs one error and leaves all targets available.
- In-game times use a monotonic clock from the scheduled cue to input. Rendering, hardware and input latency affect them. Results describe this game only.

Rank by descending total, then descending rounded mean of the three accuracy percentages, then faster median signal time (missing last), earlier completion and finally session ID. Filter by competition and optionally by local day before taking the first attempt per trimmed, lowercased nickname. Display the winning spelling and limit the board to ten players. Report and PNG rank refer to the player’s best standing even after a lower finish. Personal best matches a case-insensitive nickname in this competition. Nicknames are unverified and may collide.

Internal tiers start at Rookie 0, Contender 750, Challenger 1,500, Elite 2,100 and Arena Champion 2,600. These are game thresholds with no population or professional benchmarks.

## Ghost comparison

Reflex Arena 2.1 uses rules v2 because hit detection changed. The point formula is unchanged. Archived v1 scores never enter current comparisons. The difference is the current score minus the latest one-second rival sample. Bonuses and penalties apply independently to each recorded run. The comparison has no scoring effect. The first compatible recording can be below a higher legacy score that lacks samples.
