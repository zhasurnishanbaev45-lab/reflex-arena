import { it, expect } from "vitest";
import { Engine } from "../../src/game/engine";
import {
  empty,
  score,
  rank,
  valid,
  nickname,
  random,
  median,
  version,
} from "../../src/scoring";
const perfect = { ...empty(), hits: 36, times: Array(36).fill(200) };
it("normalizes perfect rounds and caps excess", () => {
  expect(score(0, perfect)).toBe(1000);
  expect(score(1, { ...perfect, tiles: 30 })).toBe(1000);
  expect(score(2, { ...perfect, hits: 45 })).toBe(1000);
});
it("floors penalties and silence", () => {
  for (const i of [0, 1, 2]) {
    expect(score(i, empty())).toBe(0);
    expect(score(i, { ...perfect, errors: 500 })).toBe(0);
  }
});
it("penalizes incorrect clicks and missed targets", () => {
  expect(score(0, { ...perfect, errors: 1 })).toBeLessThan(1000);
  expect(score(0, { ...perfect, miss: 1 })).toBeLessThan(1000);
});
it("balances speed and accuracy", () => {
  const slow = score(0, { ...perfect, times: Array(36).fill(800) });
  expect(slow).toBeLessThan(1000);
  expect(slow).toBeGreaterThan(score(0, { ...perfect, errors: 20 }));
});
it("rejects nonfinite and negative inputs", () => {
  for (const n of [Infinity, NaN, -1])
    expect(score(0, { ...perfect, hits: n })).toBe(0);
});
it("handles median and name boundaries", () => {
  expect(median([1, 5, 3, 9])).toBe(4);
  expect(median([])).toBeNull();
  expect(nickname("   ")).toBe(false);
  expect(nickname("Жан")).toBe(true);
});
it("reproduces seed schedules independent of player input", () => {
  expect(random("a")()).not.toBe(random("b")());
  const a = new Engine("a", 0),
    b = new Engine("a", 0);
  for (let i = 3000; i < 33000; i += 100) {
    a.tick(i);
    b.tick(i);
    if (i === 3000) a.hit(a.targets[0].x, a.targets[0].y, i);
    if (i > 4000) expect(a.targets).toEqual(b.targets);
    for (const t of b.targets) {
      expect(t.x).toBeGreaterThan(55);
      expect(t.y).toBeLessThan(425);
    }
    if (b.targets.length === 2)
      expect(Math.abs(b.targets[0].x - b.targets[1].x)).toBeGreaterThan(110);
  }
});
it("never credits a target twice", () => {
  const e = new Engine("a", 0);
  e.tick(3000);
  const { x, y } = e.targets[0];
  e.hit(x, y, 3100);
  e.hit(x, y, 3100);
  expect(e.s.hits).toBe(1);
  expect(e.s.errors).toBe(1);
});
it("transitions once at exact deadlines and rejects late input", () => {
  const e = new Engine("a", 0);
  e.tick(2999);
  expect(e.phase).toBe("countdown");
  e.tick(3000);
  expect(e.phase).toBe("play");
  e.hit(10, 10, 33000);
  expect(e.phase).toBe("transition");
  expect(e.stats[0].miss).toBe(36);
  e.tick(36000);
  e.tick(66000);
  e.tick(69000);
  e.tick(99000);
  e.tick(101000);
  expect(e.s.miss).toBe(45);
  expect(e.phase).toBe("results");
  expect(e.points).toEqual([0, 0, 0]);
  e.reset();
  e.tick(110000);
  expect(e.phase).toBe("reset");
});
it("freezes practice only while paused", () => {
  const e = new Engine("a", 0);
  e.pause(5000);
  e.tick(10000);
  e.resume(14000);
  expect(e.elapsed).toBe(2000);
});
it("plays each round perfectly with guarded rule previews", () => {
  const e = new Engine("a", 0);
  for (let t = 3000; t <= 99000; t += 10) {
    e.tick(t);
    if (e.phase !== "play") continue;
    if (e.round === 1) {
      if (e.elapsed >= e.ready && e.next === Infinity)
        e.hit(0, 0, t, e.sequence[e.step]);
    } else for (const a of [...e.targets]) if (a.ok) e.hit(a.x, a.y, t);
  }
  expect(e.points).toEqual([1000, 1000, 1000]);
  expect(e.s.switches).toEqual([3, 3, 3]);
});
const row = {
  id: "1",
  name: "AA",
  seed: "day",
  competition: "day",
  version,
  time: 100,
  complete: true as const,
  total: 0,
  accuracy: 0,
  median: null,
  points: [0, 0, 0],
  stats: [{ ...empty(), miss: 36 }, empty(), { ...empty(), miss: 45 }],
};
it("validates stored completed sessions", () => {
  expect(valid(row)).toBe(true);
  for (const invalid of [
    { time: -1 },
    { practice: true },
    { seed: "other" },
    { complete: false },
    { version: "old" },
    { stats: [] },
    { total: 3000 },
    { id: "" },
  ])
    expect(valid(Object.assign({}, row, invalid))).toBe(false);
});
it("orders ties by accuracy, median, time and id", () => {
  for (const better of [
    { accuracy: 1 },
    { median: 200 },
    { time: 99 },
    { id: "0" },
  ])
    expect(rank({ ...row, ...better }, row)).toBeLessThan(0);
});
