# Competitive Intelligence scoring

Each of three 30-second rounds contributes 0–1,000 points. Retaining 3,000 keeps the scoreboard, export cards and 90 ghost samples readable. A point has different meaning across editions. Keep tables separate. See [paired calibration](GAME-BALANCE.md) and [V2](scoring-methodology.md).

## From play to points

Let H count successful rings, **whole sequences** or correct shapes, E count wrong interactions, M count expired targets and F count premature actions. Partial sequences earn no tiles. Mistakes end the current recall attempt. Signal and Decision leave other valid targets available. Tapping removed targets cannot score again.

| Round | Coverage C | Speed S | Variation D | Error cost K |
| --- | --- | --- | --- | --- |
| Signal Rush | H / 36 | mean of clip(1 − t/930) | mean absolute distance from median t, divided by 930 | 14 |
| Pattern Recall | completed tiles / 46 | 1 | 0 | 26 |
| Decision Storm | H / 45 | mean of clip(1 − t/2000) | 0 | 14 |

Clip limits a value to [0,1]. Time t is integer milliseconds since activation, floored from monotonic elapsed time. Signal has 12 windows each of 930, 830 and 740 ms. A common reference keeps equal times equally valuable. Decision has 15 waves with three matches each. The first wave of each group has a 650 ms preview. Each hit is measured from the end of any preview, including time spent selecting earlier shapes. Mixing those sequential selections into ring variability would punish the task itself.

For recall, the completed lengths are 3,4,5,6,7,7,7,7. Eight sequences require 25,760 ms of presentation and at least 3,500 ms between them. A ninth cannot fit. The time budget already rewards faster completion. No extra bonus for rushing tiles. M is zero here. F includes actions during watch, recall lockout and rule preview. Pre-round countdown input earns nothing.

For H > 0, precision P = H / (H + E + M).

    Q = 1 − 0.18(1 − P) − 0.38(1 − S) − 0.16D
    points = clamp(Math.round(1000 × C × Q − K × E − 10 × F), 0, 1000)

Zero hits give zero. A singleton has zero scoring deviation and unknown profile consistency. Use the exact median for D, averaging the central pair. Bounded per-hit speed and coverage limit a lucky ring's direct speed contribution to 10.56 points. A miss loses coverage and precision. False starts reset streaks. There is no streak multiplier. The precision and variation coefficients cap their individual losses at 180 and at most 80 points for full ring coverage. A wrong sequence costs more than a wrong tap because it ends a multi-tile attempt. These game design choices remain open to human calibration.

Round once per round, halves toward positive infinity. Sum integers. At 36 clean hits of 465 ms the result is 810. At 225 ms it is 908 versus V2's 1,000. One premature action reduces 810 to 800. One clean three-tile sequence earns 65. All 45 matches averaging 500 ms earn 905. Invalid counts, timings or incompatible completed tile counts score zero in the guarded calculator. Only a complete validated replay qualifies for V3 ranking.

## Ordering

Sort by total descending, rounded mean round accuracy descending, rounded median ring latency ascending (missing last), earlier finish, then ID via localeCompare. Keep the best row per trimmed lowercase alias. Tournament stage, input policy, seed and scoring rules must agree. Cross-input challenges and practice never rank. These metrics describe this game only.
