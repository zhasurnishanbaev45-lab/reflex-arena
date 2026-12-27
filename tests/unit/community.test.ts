import { expect, test } from "vitest";
import {
  duration,
  replay,
  schedule,
  type Tap,
} from "../../src/community/combat";
import {
  change,
  createBattle,
  express,
  leaders,
  restoreBattle,
  wavesFor,
  type Battle,
} from "../../src/community/model";
const at = 100000;
const initial = (max = 2000) =>
  createBattle({
    id: "qa",
    name: "Test",
    expected: 10,
    max,
    created: 1,
    policy: "Automatic",
  });
const start = (hp?: number) => change(initial(hp), { type: "start", at });
const join = (b: Battle, id = "a") =>
  change(b, { type: "join", id, name: "Player", at });
function finish(b: Battle, hits = 2, delay = 200) {
  const trace: Tap[] = wavesFor(b.seat!)
    .slice(0, hits)
    .map((w, i) => [w.ready + delay + i, w.order[0], "key"]);
  return { type: "finish" as const, trace, id: b.seat!.id, at: at + duration };
}
const play = (b: Battle, id = "a") => {
  const j = join(b, id);
  return change(j, finish(j));
};
const approve = { type: "approve" as const, at, id: "a", reason: "Observed" };
test("created, paused, resumed and recovered", () => {
  expect(() => join(initial())).toThrow();
  const p = change(start(), { type: "pause", at });
  expect(() => join(p)).toThrow();
  const j = join(change(p, { type: "resume", at }));
  expect(() => join(j, "b")).toThrow();
  expect(() =>
    change(j, { type: "recover", id: "a", at, reason: " " }),
  ).toThrow();
  expect(
    change(restoreBattle(j), { type: "recover", id: "a", at, reason: "Reload" })
      .seat,
  ).toBeUndefined();
});
test.each([NaN, Infinity, -1, 0, 0.1, 10000001])("reject health %s", (hp) =>
  expect(() => initial(hp)).toThrow(),
);
test("exact thresholds and one-time breach", () => {
  let b = start(1120);
  for (let i = 1; i <= 7; i++) {
    b = play(b, String(i));
    expect(b.phase).toBe(i < 3 ? 1 : i < 7 ? 2 : 3);
  }
  expect(b.hp).toBe(336);
  expect(b.crossings).toHaveLength(2);
  const r = change(b, { ...approve, type: "reverse", id: "7" });
  expect(r.hp).toBe(448);
  expect(play(r, "8").crossings).toHaveLength(2);
});
test("cross both, cap victory, seal and archive", () => {
  const b = play(start(3));
  expect(b.hp).toBe(0);
  expect(b.crossings).toHaveLength(2);
  expect(leaders(b)[0].damage).toBe(3);
  expect(() => join(b, "b")).toThrow();
  expect(() => change(b, { ...approve, type: "reverse" })).toThrow();
  expect(restoreBattle(change(b, { type: "archive", at })).state).toBe(
    "Archived",
  );
});
test("pending, immutable evidence and idempotent approval", () => {
  const b = join(start()),
    f = finish(b, 8, 20),
    p = change(b, f);
  expect(p.hp).toBe(b.hp);
  expect(change(p, f)).toBe(p);
  expect(() => change(p, { ...f, trace: [] })).toThrow();
  const ok = change(restoreBattle(p), approve);
  expect(ok.hp).toBeLessThan(p.hp);
  expect(change(ok, approve)).toBe(ok);
  const no = change(p, { ...approve, type: "reject" });
  expect(no.hp).toBe(p.hp);
  expect(() => change(no, approve)).toThrow();
  expect(() => restoreBattle({ ...ok, hp: 1 })).toThrow();
  expect(() =>
    restoreBattle({ ...ok, rows: [{ ...ok.rows[0], score: Infinity }] }),
  ).toThrow();
});
test("empty, premature completion, unordered, invalid and random spam", () => {
  const b = join(start()),
    f = finish(b, 0);
  expect(change(b, f).hp).toBe(b.hp);
  expect(() => change(b, { ...f, at })).toThrow();
  for (const trace of [
    [[0, 6, "mouse"]],
    [[0, 1, "bot"]],
    [
      [3, 2, "key"],
      [2, 1, "key"],
    ],
    [[-1, 1, "touch"]],
  ])
    expect(() => change(b, { ...f, trace: trace as Tap[] })).toThrow();
  const taps: Tap[] = Array.from({ length: 510 }, (_, i) => [
    i * 100,
    i % 6,
    "mouse",
  ]);
  expect(change(b, { ...f, trace: taps }).hp).toBe(b.hp);
});
test("Express uses one isolated 51s schedule and equivalent controls", () => {
  const b = join(express()),
    w = wavesFor(b.seat!);
  expect(duration).toBe(51000);
  expect(w).toEqual(schedule("Express-1", 1));
  expect(w.map((x) => x.round).join("")).toBe("00000000001112222222222");
  const f = finish(b);
  for (const input of ["mouse", "key", "touch"] as const)
    expect(
      replay(
        w,
        f.trace.map(([t, n]) => [t, n, input]),
      ).score,
    ).toBe(112);
  expect(change(b, f).rows[0].rules).toBe("Express-1");
  expect(change(b, f).hp).toBe(1);
});
import { samples } from "../../src/community/samples";
test("post-victory pending entries can only close with a reason", () => {
  const j = join(start(100)),
    pending = change(j, finish(j, 8, 20));
  const win = play(pending, "winner");
  expect(win.state).toBe("Victory");
  expect(() => change(win, approve)).toThrow();
  expect(() => change(win, { type: "archive", at })).toThrow();
  const close = change(win, {
    ...approve,
    type: "reject",
    reason: "Closed before review",
  });
  expect(restoreBattle(change(close, { type: "archive", at })).finisher).toBe(
    "winner",
  );
});
test("changed phase cannot rewrite prior schedule and delayed approval uses the original trace", () => {
  const j = join(start(300)),
    pending = change(j, finish(j, 8, 20));
  const later = play(pending, "next");
  expect(later.phase).toBe(2);
  expect(wavesFor(join(later, "c").seat!)[10].order.length).toBe(4);
  const win = change(later, approve);
  expect(win.rows[0].phase).toBe(1);
  expect(win.rows[0].score).toBe(pending.rows[0].score);
  expect(restoreBattle(win).crossings.map((x) => x.phase)).toEqual([2, 3]);
});
test("short progress isolates mode and phase and excludes pending", () => {
  const first = play(start(300)),
    second = play(first, "b");
  const j = join(express(), "solo");
  const data = samples("player", [], [second, change(j, finish(j))]);
  expect(new Set(data.map((d) => d.group)).size).toBe(3);
  expect(samples("player", [], [change(j, finish(j, 8, 20))])).toEqual([]);
});
test("recovery matches seat, requires reason and holds imported credit", () => {
  const j = join(start());
  expect(() =>
    change(j, { type: "recover", id: "stale", reason: "Reload", at }),
  ).toThrow();
  expect(() => change(j, { ...finish(j), recovery: " " })).toThrow();
  const pending = change(j, { ...finish(j), recovery: "Emergency file" });
  expect(pending.hp).toBe(j.hp);
  expect(pending.rows[0].status).toBe("Pending");
  expect(change(pending, approve).hp).toBeLessThan(j.hp);
});
test("no tracking changes when replay fails, wrong node closes wave and reset archives", () => {
  const j = join(start()),
    f = finish(j);
  const [t, node, input] = f.trace[0];
  expect(
    change(j, { ...f, trace: [[t, (node + 1) % 6, input], ...f.trace] }).rows[0]
      .accepted,
  ).toBe(0);
  expect(() => change(j, { ...f, trace: [[NaN, 0, "key"]] })).toThrow();
  expect(() => change(j, { type: "reset", at, reason: "busy" })).toThrow();
  const empty = change(j, { type: "recover", id: "a", reason: "Test", at });
  expect(() => change(empty, { type: "reset", reason: "", at })).toThrow();
  expect(
    restoreBattle(change(empty, { type: "reset", reason: "End demo", at }))
      .state,
  ).toBe("Archived");
});
