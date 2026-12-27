import { test, expect } from "vitest";
import { ownership } from "../../src/ownership";
import { accept, combo, ttl } from "../../src/community/preview";
import { schedule } from "../../src/community/combat";
import type { Battle } from "../../src/community/model";
test("stale owner cannot steal or release a new turn", () => {
  const o = ownership();
  expect(() => o.claim("")).toThrow();
  o.claim("A");
  expect(() => o.claim("B")).toThrow();
  expect(o.drop("B")).toBe(false);
  expect(o.matches("A")).toBe(true);
  expect(o.drop("A")).toBe(true);
  o.claim("B");
  expect(o.drop("A")).toBe(false);
  expect(o.matches("B")).toBe(true);
});
const b: Pick<Battle, "state" | "seat" | "id"> = {
  state: "Active",
  id: "b",
  seat: { id: "s", name: "Test", started: 1, rules: "Core-1", phase: 1 },
};
const m = {
  version: 1,
  type: "sample",
  session: "s",
  battle: "b",
  sent: 10000,
  sequence: 3,
  hits: 1,
  combo: 1,
  impact: "hit",
  damage: 0,
  pulse: 1,
  elapsed: 2300,
};
test("only newer live samples match the active seat", () => {
  expect(accept(m, b, 2, 10001)).toBe(true);
  for (const n of [3, 4]) expect(accept(m, b, n, 10001)).toBe(false);
  for (const now of [10000 + ttl, 9000])
    expect(accept(m, b, 0, now)).toBe(false);
  expect(accept(m, { ...b, seat: undefined }, 0, 10000)).toBe(false);
  expect(accept(m, { ...b, state: "Victory" }, 0, 10000)).toBe(false);
});
test("bounded telemetry rejects malformed fields", () => {
  for (const change of [
    { session: "other" },
    { battle: "c" },
    { type: "finish" },
    { version: 2 },
    { pulse: 513 },
    { combo: 2 },
    { hits: 24 },
    { sequence: 0 },
    { damage: Infinity },
    { damage: -1 },
    { elapsed: 51000 },
    { elapsed: NaN },
    { impact: "won" },
    { extra: 1 },
  ]) {
    expect(accept({ ...m, ...change }, b, 0, 10000)).toBe(false);
  }
});
test("combo tracks completed locks and expires at an unanswered deadline", () => {
  const w = schedule("test", 1);
  expect(combo(w, [1, 1, 0], 5200)).toBe(2);
  expect(combo(w, [1, 1, 0], 6500)).toBe(0);
  expect(combo(w, [1, 1, -1], 5200)).toBe(0);
});
