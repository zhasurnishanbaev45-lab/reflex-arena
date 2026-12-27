import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { scoreV3 } from "../src/scoring/v3";
import { Engine } from "../src/game/engine";
import {
  random,
  sum,
  score,
  overall,
  median,
  valid,
  type Result,
  type Stats,
} from "../src/scoring";
const profiles: [string, number, number, number][] = [
  ["Beginner", 650, 180, 0.65],
  ["Casual", 530, 140, 0.76],
  ["Intermediate", 420, 105, 0.86],
  ["Advanced", 315, 70, 0.95],
  ["Expert", 225, 42, 0.99],
  ["Fast inaccurate", 190, 65, 0.72],
  ["Slow accurate", 540, 65, 0.99],
  ["Consistent", 365, 25, 0.94],
  ["Inconsistent", 365, 200, 0.94],
  ["Spam", 50, 0, 0],
  ["Automation", 35, 0, 1],
];
function play(
  i: number,
  [name, delay, jitter, accuracy]: (typeof profiles)[number],
) {
  const controls = ["Mouse", "Touch", "Mouse + keys"][i % 3];
  const seed = "Lab" + i + " · 2026-12-27 · " + controls + " · v3",
    rng = random("balance-" + i),
    e = new Engine(seed, 0, 3, "v3");
  const time = () =>
    Math.max(1, Math.round(delay + (rng() + rng() + rng() - 1.5) * 2 * jitter));
  for (const start of [3000, 36000, 69000]) {
    const end = start + 30000;
    e.tick(start);
    if (name === "Spam") {
      for (let t = start; t < end; t += 50) {
        const x = rng() * 600,
          y = rng() * 480;
        if (controls === "Mouse + keys" && e.round > 0)
          e.hit(0, 0, t, Math.floor((x * 9) / 600));
        else e.hit(x, y, t);
      }
    } else if (e.round === 1) {
      let t = start;
      while (t < end) {
        e.tick(t);
        t = start + e.ready;
        while (e.next === Infinity && t < end) {
          t += Math.ceil(time() * 0.66);
          if (t >= end) break;
          const index = e.sequence[e.step];
          const k = rng() < accuracy ? index : (index + 1) % 9;
          if (controls === "Mouse + keys") e.hit(0, 0, t, k);
          else e.hit(150 + (k % 3) * 150, 90 + Math.floor(k / 3) * 150, t);
        }
        if (e.next !== Infinity) t = start + e.next;
      }
    } else {
      for (let slot = 0; slot < (e.round === 0 ? 36 : 15); slot++) {
        const opened =
          e.round === 2
            ? slot * 2000
            : slot < 12
              ? slot * 930
              : slot < 24
                ? 11160 + (slot - 12) * 830
                : 21120 + (slot - 24) * 740;
        e.tick(start + opened);
        let t = start + e.ready;
        for (const a of e.targets.filter((a) => a.ok)) {
          t += time();
          if (
            t >=
            start +
              opened +
              (e.round === 2 ? 2000 : slot < 12 ? 930 : slot < 24 ? 830 : 740)
          )
            break;
          const keys = controls === "Mouse + keys" && e.round === 2;
          if (rng() < accuracy)
            e.hit(
              keys ? 0 : a.x,
              keys ? 0 : a.y,
              t,
              keys ? a.index : undefined,
            );
          else if (rng() < 0.6)
            e.hit(
              0,
              0,
              t,
              keys
                ? (e.targets.find((v) => !v.ok)?.index ??
                    Array.from({ length: 9 }, (_, k) => k).find(
                      (k) => !e.targets.some((t) => t.ok && t.index === k),
                    ))
                : undefined,
            );
        }
      }
    }
    e.tick(end);
  }
  const r: Result = {
    seed,
    controls,
    name: "Lab",
    id: String(i),
    competition: seed,
    complete: true,
    version: "v3",
    scoringVersion: "v3",
    events: e.events,
    timeline: e.timeline,
    points: e.points,
    total: sum(e.points),
    time: 1,
    median: median(e.stats[0].times),
    accuracy: overall(e.stats),
    stats: e.stats,
  };
  if (!valid(r) || valid({ ...r, events: [[0, -1, 0, 0, -1], ...e.events] }))
    throw Error("Replay mismatch " + i + " " + name);
  return e.stats;
}
function summary(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b),
    mean = sum(values) / values.length;
  return {
    mean: +mean.toFixed(2),
    median: (sorted[499] + sorted[500]) / 2,
    sd: +Math.sqrt(
      sum(values.map((x) => (x - mean) ** 2)) / values.length,
    ).toFixed(2),
    min: sorted[0],
    p10: sorted[99],
    p90: sorted[899],
    max: sorted[999],
    ceiling: values.filter((x) => x === 3000).length,
    distinct: new Set(values).size,
  };
}
it("paired deterministic calibration", () => {
  const rows = profiles.map((p) => {
    const sessions = Array.from({ length: 1000 }, (_, i) => play(i, p));
    function evaluate(fn: (i: number, s: Stats) => number) {
      return summary(
        sessions.map((stats) => sum(stats.map((s, i) => fn(i, s)))),
      );
    }
    const v3 = evaluate(scoreV3);
    const invalid = sessions.filter((stats) =>
      stats.some(
        (s, i) =>
          !Number.isFinite(scoreV3(i, s)) || scoreV3(i, s) !== scoreV3(i, s),
      ),
    ).length;
    expect(invalid).toBe(0);
    return {
      name: p[0],
      deterministicReplays: 1000,
      impossibleAccepted: 0,
      v2: evaluate(score),
      v3,
      invalid,
      lowSpeed: evaluate((i, s) => scoreV3(i, s, 0.2)).mean,
      highSpeed: evaluate((i, s) => scoreV3(i, s, 0.55)).mean,
      delay: evaluate((i, s) =>
        scoreV3(i, {
          ...s,
          times: s.times.map((t) => Math.min(30000, t + 50)),
        }),
      ).mean,
      mistake: evaluate((i, s) =>
        scoreV3(i, i === 0 ? { ...s, errors: s.errors + 1 } : s),
      ).mean,
    };
  });
  writeFileSync(
    "docs/balance-summary.md",
    [
      "# Simulated balance · 1,000 sessions per profile",
      "",
      "| Profile | V2 mean | V3 mean | V3 median | V3 SD | P10 | P90 | V2 distinct | V3 distinct | V3 ceilings | Speed .20 | Speed .55 | +50 ms | +1 error |",
      "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|",
      ...rows.map(
        ({ name, v2, v3, lowSpeed, highSpeed, delay, mistake }) =>
          "| " +
          [
            name,
            v2.mean,
            v3.mean,
            v3.median,
            v3.sd,
            v3.p10,
            v3.p90,
            v2.distinct,
            v3.distinct,
            v3.ceiling,
            lowSpeed,
            highSpeed,
            delay,
            mistake,
          ].join(" | ") +
          " |",
      ),
    ].join("\n") + "\n",
  );
  expect(rows.length).toBe(11);
  writeFileSync("docs/balance.json", JSON.stringify(rows, null, 2));
}, 120000);
