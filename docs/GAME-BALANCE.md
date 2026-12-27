# Reproducing the simulated balance study

Run `npm run simulate:balance`. The [table](balance-summary.md) and [JSON](balance.json) contain 11 × 1,000 synthetic sessions. The JSON includes both minima, maxima, means, medians, population standard deviations, nearest-rank P10/P90, distinct counts, ceilings and validation outcomes. All numbers below describe scripts. No human performance distribution is assumed.

V2 inspection identified full ring speed credit below 250 ms and full memory coverage after 25 tiles. The concern was high-end compression. Whole-game ceiling saturation was uncommon even before the change.

## Procedure

[Lab source](../lab/balance.test.ts) drives all three rounds, rotating Mouse, Touch and Mouse + keys. Each profile reuses seeds 0–999, with Lab index, fixed date, control and version in the schedule and a separate balance-index random stream. For paired scoring the same V3 engine statistics go through both formulas. This isolates scoring effects and does not recreate every old frame or device. Each positive delay is rounded from a base plus twice the jitter times the centered sum of three independent pseudo-random uniforms, minimum 1 ms.

| Script | Base ms | Jitter | Probability correct |
| --- | ---: | ---: | ---: |
| Beginner | 650 | 180 | .65 |
| Casual | 530 | 140 | .76 |
| Intermediate | 420 | 105 | .86 |
| Advanced | 315 | 70 | .95 |
| Expert | 225 | 42 | .99 |
| Fast inaccurate | 190 | 65 | .72 |
| Slow accurate | 540 | 65 | .99 |
| Consistent | 365 | 25 | .94 |
| Inconsistent | 365 | 200 | .94 |
| Automation | 35 | 0 | 1 |

Recall uses 66% of the sampled delay per tile and substitutes the adjacent index on error. For rings and shapes the script accumulates delay, stops at expiry and turns 60% of failed trials into wrong presses, otherwise skips. Spam uses uniform random coordinates or cells every 50 ms. These scripted inputs omit hardware lag and motor travel.

## Findings and trade-offs

- Advanced to Expert mean separation increased from 318.95 to 379.78. Expert distinct totals rose from 130 to 192. Beginner distinct totals fell from 502 to 433 and Intermediate from 626 to 516. Individual ranks can overlap. No blanket improvement across the field.
- Expert averaged 2,452.54 versus 1,095.67 for Fast inaccurate. Consistent beat Inconsistent by 47.38. Slow accurate dropped below Advanced. At speed weight .20 it would still lead 2,191.43 to 2,184.72. At .55 Beginner drops to 422.44. We chose .38 to reward pace while retaining credit for slower play.
- Adding 50 ms to successful times at fixed coverage reduced Expert by 29.62. One extra ring error reduced it by 18.71. These are formula perturbations, excluding additional deadline misses. Other coefficients were evaluated together in the paired comparison. They have not been independently optimized.
- All 11,000 valid replays passed and repeated scores agreed. Zero nonfinite outcomes and zero accepted negative-time injections. This is one mutation per run plus targeted unit cases, far from an exhaustive adversarial proof.
- Zero V3 ceilings. Random spam averaged zero. Automation still won at 2,821 versus 3,000 under V2. Its repeated near-onset times trigger review. The scripts cannot establish resistance to all strategies or validate the thresholds for a real audience.
