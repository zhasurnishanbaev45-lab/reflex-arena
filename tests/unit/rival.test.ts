import { it, expect } from "vitest";
import { Engine } from "../../src/game/engine";
import { competition, parseHeat } from "../../src/heats";
import { bestRival, rivalScore, hasTimeline } from "../../src/rival";
import {
  median,
  rank,
  standings,
  activeRuns,
  random,
  overall,
  sum,
  valid,
  version,
  type Result,
} from "../../src/scoring";
const open = {
  event: "Arena",
  date: "2026-12-26",
  controls: "Mouse",
  rotation: 0,
  heat: "",
};
const seed = competition(open);
function run(hits = 1): Result {
  const e = new Engine(seed, 0);
  for (let t = 3000; t < 33000; t += 100) {
    e.tick(t);
    const a = e.targets.find((t) => t.ok);
    if (a && e.s.hits < hits) e.hit(a.x, a.y, t);
  }
  for (const t of [33000, 36000, 66000, 69000, 99000]) e.tick(t);
  return {
    id: String(hits),
    name: "Player",
    competition: seed,
    seed,
    version,
    stats: e.stats,
    timeline: e.timeline,
    points: e.points,
    total: sum(e.points),
    complete: true,
    time: 100,
    median: median(e.stats[0].times),
    accuracy: overall(e.stats),
  };
}
it("uses the v2 seed and scopes heat, date, rotation and input changes", () => {
  expect(seed).toBe("Arena · 2026-12-26 · Mouse · v2");
  const configs = [
    open,
    { ...open, heat: "Finals" },
    { ...open, rotation: 1, heat: "Finals" },
    { ...open, controls: "Touch" },
    { ...open, date: "2026-12-27" },
  ];
  expect(new Set(configs.map(competition)).size).toBe(5);
  for (const config of configs)
    expect(parseHeat(competition(config))).toEqual(config);
});
it("samples missed slots at their deadlines before any late hit", () => {
  const e = new Engine(seed, 0);
  e.tick(3000);
  e.hit(e.targets[0].x, e.targets[0].y, 3100);
  const initial = sum(e.points);
  e.tick(3999);
  expect(e.seconds).toBe(0);
  e.hit(0, 0, 4000);
  expect(e.timeline).toEqual([initial]);
  e.tick(8500);
  expect(e.timeline[1]).toBeLessThan(initial);
  expect(e.timeline[4]).toBe(sum(e.points));
  e.tick(33000);
  expect(e.seconds).toBe(30);
  e.tick(35999);
  expect(e.seconds).toBe(30);
});
it("records exactly 90 samples and no transition or reset time", () => {
  const r = run(36);
  expect(r.timeline).toHaveLength(90);
  expect(r.timeline?.[29]).toBe(1000);
  expect(r.timeline?.[89]).toBe(r.total);
  expect(valid(r)).toBe(true);
  const rival = bestRival([r], seed)!;
  expect(rivalScore(rival, 0.9)).toBe(0);
  expect(rivalScore(rival, 1.9)).toBe(r.timeline?.[0]);
  expect(rivalScore(rival, 89)).toBe(r.timeline?.[88]);
});
it("skips old, truncated, incompatible and unranked runs, retains legacy ranks", () => {
  const r = run(36),
    old = { ...r, timeline: undefined };
  expect(valid(old)).toBe(true);
  expect(
    bestRival(
      [
        old,
        { ...r, timeline: [10] },
        { ...r, practice: true },
        { ...r, complete: false } as unknown as Result,
        { ...r, seed: "other" },
        { ...r, version: "v0" },
      ],
      seed,
    ),
  ).toBeUndefined();
  expect(hasTimeline({ ...r, timeline: Array(90).fill(0) })).toBe(false);
  const slow = run(20),
    fast = run(30);
  expect(bestRival([old, slow, fast], seed)?.id).toBe(fast.id);
  expect(bestRival([r], seed + "x")).toBeUndefined();
});
it("reconstructs the same timeline at different frame rates including misses", () => {
  function play(interval: number) {
    const e = new Engine(seed, 0);
    for (const start of [3000, 36000, 69000]) {
      e.tick(start);
      for (let step = 0; step < 30000; step += interval) {
        e.tick(start + step);
        if (step % 3000 === 0 && e.round !== 1) {
          const target = e.targets[0];
          if (target) e.hit(target.x, target.y, start + step);
        }
      }
      e.tick(start + 30000);
    }
    return e.timeline;
  }
  expect(play(10)).toEqual(play(750));
});
it("does not reopen memory tiles at the deadline or count them as decision misses", () => {
  const e = new Engine(seed, 0);
  e.tick(33000);
  e.tick(36000);
  for (const k of e.sequence) e.hit(0, 0, 65000, k);
  expect(e.s.hits).toBe(1);
  e.tick(66000);
  expect(e.targets).toHaveLength(0);
  e.tick(70000);
  for (const t of e.targets.filter((t) => t.ok)) e.hit(t.x, t.y, 70000);
  expect(e.s.miss).toBe(0);
  expect(sum(e.points)).toBe(187);
  e.tick(99000);
  expect(e.s.hits + e.s.miss).toBe(45);
  expect(
    valid({
      ...run(),
      stats: e.stats,
      points: e.points,
      accuracy: overall(e.stats),
      total: sum(e.points),
      median: null,
      timeline: e.timeline,
    }),
  ).toBe(true);
});

it("archives previous rules and reuses only their heat settings", () => {
  const config = { ...open, heat: "Finals", rotation: 2 };
  const current = competition(config);
  const oldId = current.replace(" · v2", " · v1");
  const old = { ...run(36), version: "v1", competition: oldId, seed: oldId };
  const live = { ...run(30), competition: current, seed: current };
  const mixed = [
    old,
    { ...old, competition: current, seed: current },
    run(35),
    live,
  ];
  expect(valid(old)).toBe(true);
  expect(parseHeat(oldId)).toEqual(config);
  expect(activeRuns(mixed, current)).toEqual([live]);
  expect(bestRival(mixed, current)?.id).toBe(live.id);
  expect(bestRival([old], oldId)).toBeUndefined();
});

it("keeps the highest attempt per nickname and respects tie breaks without losing history", () => {
  const high = { ...run(35), name: "Sky" };
  const late = { ...high, id: "late", time: 101, name: "SKY" };
  const low = { ...run(20), name: "sky" };
  const other = { ...run(25), name: "Star" };
  const rows = [low, late, other, high].sort(rank);
  expect(standings(rows)).toEqual([high, other]);
  expect(rows).toEqual([high, late, other, low]);
  expect(standings(rows.filter((r) => r.time > 100))).toEqual([late]);
});

it("validates 300 deterministic sessions with varied pointer offsets and frame intervals", () => {
  for (let i = 0; i < 300; i++) {
    const seed = "session-" + i;
    const rng = random(seed);
    const e = new Engine(seed, 0);
    for (const start of [3000, 36000, 69000]) {
      for (
        let t = start;
        t < start + 30000;
        t += 80 + Math.floor(rng() * 650)
      ) {
        e.tick(t);
        const a =
          e.round === 1
            ? e.targets[e.sequence[e.step]]
            : e.targets[Math.floor(rng() * e.targets.length)];
        if (a && rng() < 0.85)
          e.hit(a.x + rng() * 110 - 55, a.y + rng() * 110 - 55, t);
      }
      e.tick(start + 30000);
    }
    const r = {
      ...run(),
      seed,
      competition: seed,
      stats: e.stats,
      timeline: e.timeline,
      points: e.points,
      total: sum(e.points),
      accuracy: overall(e.stats),
      median: median(e.stats[0].times),
    };
    expect(valid(r), seed).toBe(true);
    expect(hasTimeline(r), seed).toBe(true);
  }
});
