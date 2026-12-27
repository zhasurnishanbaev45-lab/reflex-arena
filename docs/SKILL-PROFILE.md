# Reading a Skill Profile

Start with points and rank. Open **Skill Profile** below the replay controls for context. The four meters include numbers and accessible names. They describe actions during this run. They have no medical or intelligence interpretation.

- **Reaction speed** shows 100 × (900 − median ring ms) / 650. This familiar profile scale can reach 100 while the V3 game still distinguishes faster players.
- **Accuracy** averages the three per-round percentages equally before rounding. The recall unit is a complete sequence. An empty round contributes zero.
- **Consistency** shows 100 × (1 − mean absolute distance from the rounded ring median / 325). Requires two hits. The raw timing section uses the exact median before display rounding.
- **Input discipline** shows 100 × successes / (successes + errors + false starts). Ignored targets lower accuracy separately. Without actions or with legacy rules this reads N/A.

Clamp each meter to 0–100 and round to nearest. The formula selector retains recall tiles relative to 25 and shape matches relative to 45. Those are descriptive milestones. Scoring uses its [own denominators](SCORING-V3.md). The strongest available dimension and lowest dimension select a tip in stable display order. The chart lists successful rings in order with an accessible millisecond sequence. P10 and P90 interpolate sorted positions (n−1)p. Compare equal first and last halves using medians, omitting a central odd hit. Misses have no invented response time. Separate round rows retain errors and expirations.

## Personal progress

Expand **Alias history** after ranking. See the most recent ten attempts, running best, accuracy, median, consistency, last-five mean and change since the first comparable finish. Comparisons stay within the same alias and competition, including its rules, stage and control policy. A different day or rotated seed can therefore start empty.

The separate Personal progress disclosure groups matching aliases across dates by mode, rule version, difficulty or phase, and input policy. A selector switches whole comparison groups. Schedules can differ. A small point change cannot establish learning. Only available local records appear.

## Adaptive practice

Select Practice and enable Adaptive training. Each run begins at Intermediate. Four blocks of nine rings use radii of 58, 55, 48, 41 or 34 game units from Beginner to Elite. At each boundary advance one level if accuracy is at least 88%, mean hit time at most 480 − 25 × level ms (zero-based) and mean absolute distance from that mean at most 110 ms. Drop one for under 60%, four misses, mean above 670 ms or spread above 220 ms. Otherwise hold. Separate thresholds and complete blocks limit oscillation. The HUD shows the level and updated radius. Each session starts fresh. Level history appears after training. No adaptive result can become a ranked ghost or shared challenge.
