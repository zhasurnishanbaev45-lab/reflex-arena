# Core-1 and Express-1

The shared combat module generates 23 opportunities. Input tuples contain elapsed integer milliseconds, node 0–5 and mouse, touch or key. Times must be nondecreasing and within [0, 51000). Accept at most 512 recorded inputs. Each wave has one solution. Incorrect, premature, repeated or between-wave presses cost 15 points. A wrong or premature input within an open wave ends that wave. Partial sequences count toward input precision but never yield objective points. Missing a window loses its possible points.

* Shield or Surge success earns 40 plus max(0, 20 − floor(response ms / 50)). Measure from activation.
* Each complete pattern earns 100. No speed bonus for recall.
* Score is the sum less error cost, floored at zero. Maximum 1,500.
* Precision A is floor(100 × correct inputs / all recorded inputs), zero if empty.
* Below two complete objectives or 45% precision, damage is zero. Otherwise damage is floor(score × (100 + A) / 200). Actual credit is capped at remaining HP. Two clean 200 ms strikes earn 112 points and up to 112 HP. Roles and phase transitions add zero.
* Express uses the score only. Accepted attempts order by descending points and earlier finish. The local top ten can include repeat players. Boss totals aggregate accepted damage by normalized alias and preserve first contribution order on ties.

Roles describe this run only. Fewer than four objectives gives Unassigned. Otherwise apply the first match in order. Striker requires eight shield hits and an average speed bonus of at least 14 across timed hits. Analyst completes all three patterns. Tactician gets eight Surge hits. Sentinel has at least 90% input precision. Operator is the remaining participation role. No intelligence, health or personality inference.

The [review rules](ANTI-CHEAT.md) apply before credit. These formulas are independent of [V3](SCORING-V3.md) and V2.
