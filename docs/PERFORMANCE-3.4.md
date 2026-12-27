# 3.4 measurements

Automated Chrome on local macOS arm64, using production assets. See [versions and commands](TESTING-REPORT-3.4.md). Multiple regression runs shared the host. Results include browser scheduling and automation overhead. They do not describe human queue time or a venue GPU.

## Handoff and storage

ENDURANCE=1 drives 100 consecutive offline Community turns using accelerated Playwright time, two successful targets per visit and fresh IDs. The test exports the event, replays it and checks distinct IDs, acceptance and HP conservation. All 100 succeeded with zero missing, zero duplicate, zero page exceptions and 39,802 HP remaining from 50,000. The random seat IDs affect schedules and therefore the final HP. The separate simulations below are seeded.

| Chrome observation | 3.3 | 3.4 RC |
|---|---:|---:|
| Handoff min / mean / max ms | 29 / 32.79 / 73 | 27 / 41.96 / 156 |
| After-GC heap bytes, turn 1 | 3,672,984 | 3,675,272 |
| After-GC heap bytes, turn 100 | 5,028,224 | 5,124,852 |
| Sampled JS listeners | 185 | 186–187 |
| Initial JS kB / gzip | 372.65 / 124.20 | 382.40 / 127.34 |
| Deferred JS kB / gzip | 1,217.75 / 336.18 | 1,217.79 / 336.20 |

Sampled after collection at 1, 25, 50, 75 and 100 turns, heap grew through 4,469,808, 4,747,872 and 4,990,228 bytes. Node counts were 114, 111, 111, 108 and 111. Zero canvases remained on sampled short handoffs. The separate 20-reset test saw one live full-game canvas per run. A growing journal and heap merit a shift-length test. There is no demonstrated speedup or proof of leak-free operation. Another intermediate 3.4 run averaged 35.16 ms.

Handoff is the interval from detected result through automated Next player to a visible start control. Two real-time Express turns took 51.575 and 51.356 seconds from start click to detected result. The first navigation to result took 53.774 seconds. Handoffs took 48 and 146 ms. Real-time Standard took 99.306 seconds. These timings exclude human reading, registration and movement. No human throughput claim follows.

## Simulation results

- The unchanged [individual lab](balance-summary.md) ran 11 profiles × 1,000 seeded sessions. V3 P10 / median / P90 were 372 / 523 / 692 for beginners, 1251 / 1450 / 1685 for intermediate players and 2320 / 2471 / 2514 for experts. The lab also compares V2, altered weights, extra latency and errors.
- At 700 HP per expected visitor, wins per 100 trials were 63, 65, 71, 82 and 94 for 10, 25, 50, 100 and 250 visitors. Totals were 375 wins, 125 unfinished, 41,492 visits, 37,099 positive contributions, 997 phase changes, 2,426 held rows and 39,807 duplicate finish retries without extra credit. The simulated spam, automation and abandonment profiles received zero accepted HP. This is specific to the modeled inputs.
- Both labs reproduced their tracked outputs byte-for-byte. See [community assumptions and distributions](COMMUNITY-BALANCE.md), [raw events summary](community.json) and [individual summary](balance.json). No real participants were involved.

## Live display probe

A single six-second Playwright observation per version ran on a fresh local Chrome context with a player, TV and desk. Both 3.3 and 3.4 reported 60 requestAnimationFrame callbacks/s and 17 ms P95 callback intervals on both active surfaces. One correct click per version took about 1.2 ms from document capture to observing the lock count DOM mutation. Navigation loadEventEnd was 43 ms initial and 14 ms offline on 3.3, 48 ms and 11 ms on 3.4. This small sample does not measure physical FPS, input hardware latency, paint completion or a statistically meaningful change. Reproduce with PROFILE_CORE=1 and performance.spec.ts.

In the two-hit integration case the receiver counted 23 samples on Chrome, 22 on Firefox, 24 on WebKit and 22 on nested Chrome by the first two-lock assertion. The windows from the first visible feed to assertion were 4.135, 4.134, 4.475 and 4.226 seconds respectively. Counts include initial packets before the timing window. The publisher interval is 200 ms. All four cases verified that only the subsequently committed strike moved the HP bar.
