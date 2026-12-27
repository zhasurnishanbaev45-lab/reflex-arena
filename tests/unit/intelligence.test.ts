import { it, expect, vi } from "vitest";
import { saveTraining, trainingHistory } from "../../src/trainingHistory";
import { Engine } from "../../src/game/engine";
import { adjust } from "../../src/game/training";
import { deviation, percentile, review, scoreV3 } from "../../src/scoring/v3";
import {
  empty,
  valid,
  score,
  median,
  overall,
  sum,
  activeRuns,
  type Result,
} from "../../src/scoring";
import { create, seedFor, restoreCup } from "../../src/event/model";
import { encode, decode } from "../../src/challenge";
import { historyFor } from "../../src/profile";
const rings = (t: number) => ({
  ...empty(),
  hits: 36,
  times: Array(36).fill(t),
});
it("preserves legacy saturation but V3 differentiates fast runs", () => {
  expect(score(0, rings(225))).toBe(1000);
  expect(scoreV3(0, rings(0))).toBe(1000);
  expect(scoreV3(0, rings(465))).toBe(810);
  expect(scoreV3(0, rings(180))).toBeGreaterThan(scoreV3(0, rings(225)));
  expect(scoreV3(0, rings(225))).toBeLessThan(1000);
});
it("bounds missing, extreme and invalid inputs", () => {
  for (const t of [NaN, Infinity, -1, 1e10])
    expect(scoreV3(0, rings(t))).toBe(0);
  expect(scoreV3(1, empty())).toBe(0);
  expect(scoreV3(0, { ...rings(200), miss: 1 })).toBe(0);
  expect(scoreV3(2, { ...rings(300), errors: 1000 })).toBe(0);
});
it("charges misses, errors, variability and false starts", () => {
  const base = rings(400);
  for (const s of [
    { ...base, hits: 35, miss: 1, times: base.times.slice(1) },
    { ...base, early: 1 },
    { ...base, errors: 1 },
    { ...base, times: base.times.map((_, i) => (i % 2 ? 700 : 100)) },
  ])
    expect(scoreV3(0, s)).toBeLessThan(scoreV3(0, base));
  expect(scoreV3(0, base)).toBe(scoreV3(0, structuredClone(base)));
});
it("measures timing without inventing samples", () => {
  expect(deviation([8])).toBeNull();
  expect(deviation([100, 300])).toBe(100);
  expect(percentile([], 0.1)).toBeNull();
  expect(percentile([100, 200, 300], 0.9)).toBe(280);
  expect(review([rings(190)])).toContain("Repeated ring timings");
});
it("requires samples, holds through neutral blocks and caps training", () => {
  const fast = Array(9).fill(200);
  expect(adjust(1, fast, 0, 0)).toBe(2);
  expect(adjust(2, Array(9).fill(500), 0, 0)).toBe(2);
  expect(adjust(1, fast.slice(0, 8), 0, 0)).toBe(1);
  expect(adjust(4, fast, 0, 0)).toBe(4);
  expect(adjust(2, [], 9, 0)).toBe(1);
  expect(adjust(0, [], 9, 0)).toBe(0);
  const fixed = new Engine("same", 0, 3, "v3");
  fixed.tick(32000);
  expect(fixed.levels).toEqual([]);
  expect(fixed.ring).toBe(55);
});
const seed = "Arena · 2026-12-27 · Mouse · v3";
function make(): Result {
  const e = new Engine(seed, 0, 3, "v3");
  e.tick(3100);
  const a = e.targets[0];
  expect(e.hit(a.x, a.y, 3200)).toBe(true);
  expect(e.hit(a.x, a.y, 3201)).toBe(false);
  expect(e.hit(a.x, a.y, 3150)).toBeUndefined();
  expect(e.stats[0].hits).toBe(1);
  e.tick(33000);
  expect(e.hit(150, 90, 36200)).toBe(false);
  expect(e.s.early).toBe(1);
  expect(e.earlyUntil).toBeGreaterThan(e.elapsed);
  e.tick(66000);
  e.tick(99000);
  return {
    version: "v3",
    scoringVersion: "v3",
    seed,
    competition: seed,
    events: e.events,
    controls: "Mouse",
    id: "id",
    name: "Sky",
    time: 1,
    complete: true,
    points: e.points,
    stats: e.stats,
    timeline: e.timeline,
    total: sum(e.points),
    accuracy: overall(e.stats),
    median: median(e.stats[0].times),
  };
}
it("replays hits, premature taps and duplicate actions and rejects fabricated evidence", () => {
  const r = make();
  expect(valid(r)).toBe(true);
  for (const patch of [
    { events: r.events!.slice().reverse() },
    { seed: "fake", competition: "fake" },
    { events: [] },
    { controls: "Touch" },
    { timeline: Array(90).fill(42) },
    { points: [1, 1, 1] },
    { scoringVersion: "v2" },
    { complete: false },
  ])
    expect(valid({ ...r, ...patch } as Result)).toBe(false);
});
it("isolates versions in histories, standings, challenges and event seeds", () => {
  const r = make();
  expect(decode(encode(r, "Mouse")).scoringVersion).toBe("v3");
  const old = { ...r, version: "v2" };
  expect(historyFor([old], r).attempts).toEqual([]);
  expect(activeRuns([r, old], seed)).toEqual([r]);
  const config = {
    id: "legacy",
    name: "Open",
    controls: "Touch",
    limit: 1,
    places: 2,
  };
  expect(seedFor(create(config))).toContain("/v3/");
  const legacy = create({ ...config, scoringVersion: "v2" });
  expect(seedFor(restoreCup(JSON.parse(JSON.stringify(legacy))))).toContain(
    "/v2/",
  );
});

it("keeps complete memory and shape coverage on the same scale", () => {
  expect(
    scoreV3(1, { ...empty(), hits: 8, tiles: 46, times: Array(8).fill(50) }),
  ).toBe(1000);
  expect(scoreV3(1, { ...empty(), hits: 1, tiles: 3, times: [250] })).toBe(65);
  expect(scoreV3(1, { ...empty(), hits: 1, tiles: 46, times: [250] })).toBe(0);
  expect(scoreV3(2, { ...empty(), hits: 45, times: Array(45).fill(500) })).toBe(
    905,
  );
});
it("keeps local practice bounded, deduplicated and safe on write failure", () => {
  let data = "broken";
  const r = { ...make(), practice: true, training: [1, 2, 3, 2] };
  vi.stubGlobal("localStorage", {
    getItem: () => data,
    setItem: (_: string, value: string) => {
      data = value;
    },
  });
  try {
    expect(trainingHistory("Sky")).toEqual([]);
    expect(saveTraining({ ...r, practice: false })).toBe(false);
    for (let i = 0; i < 102; i++)
      expect(saveTraining({ ...r, id: String(i) })).toBe(true);
    expect(saveTraining({ ...r, id: "101" })).toBe(true);
    expect(trainingHistory("SKY")).toHaveLength(100);
    expect(trainingHistory("Sky")[0].id).toBe("2");
    expect(trainingHistory("Other")).toEqual([]);
    vi.stubGlobal("localStorage", {
      getItem: () => data,
      setItem: () => {
        throw Error("Quota");
      },
    });
    expect(saveTraining(r)).toBe(false);
    expect(trainingHistory("Sky")).toHaveLength(100);
  } finally {
    vi.unstubAllGlobals();
  }
});
