# Community calibration

Run `npm run simulate:community`. [Source](../lab/community.test.ts) · [Full synthetic results](community.json)

Each row represents 100 events. The seed combines community, attendance and trial 0–99. Session IDs also include the visit index. The production reducer generates and replays real phase schedules. Each visitor draws one weighted profile. For normal inputs multiply base delay by a uniform factor in [0.75, 1.25), then by .65 for recall. Each correct choice uses the solution node. A failed draw presses its neighbor and stops that wave. Spam taps a uniform node every 110 ms. Abandonment releases a seat. Automation uses 30 ms before the recall factor. Pending rows stay pending. Retry every finish once and require identical state.

At 650 HP per visitor the five win counts were 73, 89, 95, 98 and 100. Increasing to 700 moved wins later while retaining a majority in every simulated size. This setting is a design choice. No human or venue calibration has been conducted.

| Visitors | HP | Wins | Unfinished | Mean visits to win | Mean credit | Median | P90 | Expert damage share | Pending | Duplicate retries | Phase changes |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|10|7000|63|37|9.17|699.13|719|1234|8.1%|66|905|198|
|25|17500|65|35|22.80|724.37|722|1248|10.5%|139|2257|199|
|50|35000|71|29|47.01|719.57|720|1245|8.9%|310|4596|200|
|100|70000|82|18|93.98|732.41|729|1249|10.3%|532|9125|200|
|250|175000|94|6|238.22|731.43|735|1248|9.3%|1379|22924|200|

Credit includes zero visits and caps the finishing blow. P10 was zero throughout. 8,086 of 8,281 beginner visits contributed, averaging 451.66 HP across all beginner visits. Experts averaged 1,370.49 HP. Slow accurate visitors averaged 1,136.16 versus 493.14 for fast inaccurate. No accepted damage from 1,212 spam, 1,685 abandoned or 1,214 automated visits. This only bounds these scripts. A slower bot can evade review. The lab omits motor travel, device latency, repeat visitors learning patterns and live review decisions.
