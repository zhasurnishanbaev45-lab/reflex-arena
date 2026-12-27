import { it, expect } from "vitest";
import { classify, metrics, historyFor } from "../../src/profile";
import { empty, version, type Result } from "../../src/scoring";
const r: Result = {
  id: "1",
  name: "Ace",
  time: 1,
  total: 0,
  points: [0, 0, 0],
  competition: "A",
  seed: "A",
  complete: true,
  accuracy: 0,
  median: null,
  version,
  stats: [{ ...empty(), miss: 36 }, empty(), { ...empty(), miss: 45 }],
};
it("omits unavailable telemetry and unearned styles", () => {
  expect(metrics(r).values).toEqual([null, 0, 0, 0, null]);
  expect(metrics(r).style).toBeUndefined();
  expect(metrics({ ...r, median: 450 }).values[4]).toBeNull();
});
it("normalizes observed speed, accuracy, tile count, decision and deviation", () => {
  const m = metrics({
    ...r,
    median: 575,
    accuracy: 72,
    stats: [
      { ...empty(), hits: 2, times: [445, 705] },
      { ...empty(), tiles: 28 },
      { ...empty(), hits: 9 },
    ],
  });
  expect(m.values).toEqual([50, 72, 100, 20, 60]);
  expect(m.spread).toBe(130);
  expect(m.style?.name).toBe("The Mastermind");
});
it("uses fixed tie order and prioritizes balanced performance", () => {
  for (const [i, name] of [
    "Speedster",
    "Sharpshooter",
    "Mastermind",
    "Strategist",
    "All-Rounder",
  ].entries()) {
    const v = [70, 70, 70, 70, 70];
    if (i < 4) v[i] = 98;
    expect(classify(v)?.name).toBe("The " + name);
  }
  expect(classify([90, 90, 20, 30, 90])?.name).toBe("The Speedster");
});
it("tracks progression in one ruleset and seed, excluding practice and other aliases", () => {
  const h = historyFor(
    [
      { ...r, time: 2, id: "2", total: 12, accuracy: 76, name: "ACE" },
      r,
      { ...r, practice: true },
      { ...r, name: "Sky" },
      { ...r, competition: "B" },
      { ...r, version: "v1" },
    ],
    r,
  );
  expect(h.attempts.map((a) => a.best)).toEqual([0, 12]);
  expect(h.trend).toBe(12);
  expect(h.average).toBe(38);
});
import { samples } from "../../src/community/samples";
it("compares aliases across dated heats while separating versions, controls and training", () => {
  const heat = (day: number, version: string, controls: string) => ({
    ...r,
    version,
    time: day,
    competition: "Open · 2026-01-0" + day + " · " + controls + " · " + version,
  });
  const data = samples(
    "ACE",
    [
      heat(1, "v2", "Touch"),
      heat(2, "v2", "Touch"),
      heat(3, "v3", "Touch"),
      heat(4, "v3", "Mouse"),
      { ...heat(5, "v3", "Mouse"), practice: true },
    ],
    [],
  );
  expect(data.map((d) => d.time)).toEqual([1, 2, 3, 4]);
  expect(new Set(data.map((d) => d.group)).size).toBe(3);
});
