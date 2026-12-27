import { it, expect } from "vitest";
import {
  create,
  transition,
  restoreCup,
  seedFor,
  finalists,
  leaders,
  remaining,
  csv,
  type Cup,
} from "../../src/event/model";
import { empty, version } from "../../src/scoring";
const draft = create({
  scoringVersion: "v2",
  id: "cup",
  name: "Campus",
  limit: 2,
  places: 4,
  controls: "Touch",
});
const next = (c: Cup) => transition(c, { type: "advance", from: c.stage });
const register = (c: Cup, name: string) =>
  transition(c, { type: "register", name });
const reserve = (c: Cup, name: string, id = "seat") =>
  transition(c, { type: "reserve", name, id, seed: seedFor(c) });
const open = next(draft),
  q = next(register(register(open, "Sky"), "Zen"));
function finish(c: Cup, name: string, id: string, time = 1) {
  const seed = seedFor(c);
  return transition(reserve(c, name, id), {
    type: "finish",
    result: {
      id,
      name,
      seed,
      competition: seed,
      version,
      complete: true,
      time,
      points: [0, 0, 0],
      total: 0,
      median: null,
      accuracy: 0,
      timeline: Array(90).fill(0),
      stats: [{ ...empty(), miss: 36 }, empty(), { ...empty(), miss: 45 }],
    },
  });
}
const played = finish(finish(finish(q, "Zen", "b"), "Sky", "a"), "Zen", "c", 2);
const closed = next(played),
  final = next(closed);
it("rejects duplicate aliases and out of order actions", () => {
  expect(() => register(register(open, "Sky"), " SKY ")).toThrow();
  expect(() => next(open)).toThrow();
  expect(() => next(q)).toThrow();
  expect(() => register(q, "Late")).toThrow();
  expect(() => reserve(closed, "Sky")).toThrow();
  expect(() =>
    transition(closed, { type: "advance", from: "Draft" }),
  ).toThrow();
});
it("reserves one station and counts interrupted runs", () => {
  const busy = reserve(q, "sky");
  expect(busy.seat?.name).toBe("Sky");
  expect(() => reserve(busy, "Zen")).toThrow();
  expect(() => next(busy)).toThrow();
  expect(() => transition(busy, { type: "release", id: "stale" })).toThrow();
  const d = transition(busy, { type: "release", id: "seat" });
  expect(remaining(d, "Sky")).toBe(1);
  expect(remaining(q, "Sky")).toBe(2);
  const exhausted = transition(reserve(d, "Sky", "two"), {
    type: "release",
    id: "two",
  });
  expect(() => reserve(exhausted, "Sky", "three")).toThrow();
  const restore = {
    type: "restore" as const,
    id: "seat",
    reason: "hardware",
    at: 12,
  };
  expect(() => transition(d, { ...restore, reason: "" })).toThrow();
  const fixed = transition(exhausted, restore);
  expect(() => transition(fixed, restore)).toThrow();
  expect(remaining(restoreCup(fixed), "sky")).toBe(1);
  expect(
    transition(played, { type: "finish", result: played.qualifying[0] }),
  ).toBe(played);
});
it("enforces attempts, resolves ties by time then ID and freezes only eligible players", () => {
  expect(remaining(played, "zen")).toBe(0);
  expect(() => reserve(played, "Zen")).toThrow();
  expect(finalists(closed)).toEqual(["Sky", "Zen"]);
  expect(finalists({ ...closed, places: 1 })).toEqual(["Sky"]);
  expect(seedFor(final)).not.toBe(seedFor(q));
  expect(() => reserve({ ...final, places: 1 }, "Zen")).toThrow();
});
it("requires every finalist and preserves both rounds through archive and restoration", () => {
  const partial = finish(final, "Zen", "e");
  expect(() => next(partial)).toThrow();
  expect(() => reserve(partial, "Zen")).toThrow();
  const completed = next(finish(partial, "Sky", "f"));
  expect(leaders(completed)[0].name).toBe("Zen");
  expect(completed.qualifying).toEqual(played.qualifying);
  const archived = next(completed);
  expect(() => next(archived)).toThrow();
  expect(csv(archived).split("\r\n")).toHaveLength(6);
  for (const event of [
    draft,
    open,
    q,
    played,
    closed,
    final,
    partial,
    completed,
    archived,
    transition(q, { type: "retire" }),
  ])
    expect(restoreCup(JSON.parse(JSON.stringify(event)))).toEqual(event);
});
it("rejects forged stages, extra attempts, mismatched seeds and invalid totals", () => {
  for (const value of [
    { ...q, stage: "Completed" },
    { ...played, limit: 1 },
    { ...played, id: "other" },
    { ...played, qualifying: [{ ...played.qualifying[0], total: 500 }] },
    reserve(q, "Sky"),
  ])
    expect(() => restoreCup(value)).toThrow();
});
function manage(
  c: Cup,
  name: string,
  decision: Extract<
    import("../../src/event/model").Action,
    { type: "manage" }
  >["decision"],
  alias?: string,
) {
  return transition(c, {
    type: "manage",
    person: c.people.find((p) => p.name === name)!.id,
    decision,
    reason: "review",
    at: 1,
    alias,
  });
}
it("resolves no-show and no winner without inventing scores", () => {
  const partial = finish(final, "Sky", "winner");
  const completed = next(manage(partial, "Zen", "No-show"));
  expect(leaders(restoreCup(completed))).toHaveLength(1);
  expect(
    leaders(next(manage(manage(final, "Zen", "No-show"), "Sky", "Withdrawn"))),
  ).toEqual([]);
});
it("disqualification retains the original score but excludes it from winners", () => {
  const both = finish(finish(final, "Zen", "z"), "Sky", "s");
  const resolved = next(manage(both, "Sky", "Disqualified"));
  expect(resolved.final).toHaveLength(2);
  expect(leaders(restoreCup(resolved)).map((x) => x.name)).toEqual(["Zen"]);
});
it("promotes in order only before the final", () => {
  const cut = next(
    finish(
      finish(
        next(register(register({ ...open, places: 1 }, "Sky"), "Zen")),
        "Sky",
        "1",
      ),
      "Zen",
      "2",
    ),
  );
  expect(finalists(manage(cut, "Sky", "Withdrawn"))).toEqual(["Zen"]);
  expect(finalists(manage(next(cut), "Sky", "Withdrawn"))).toEqual(["Sky"]);
});
it("keeps participant IDs across moderation and honors late cutoff", () => {
  const late = register({ ...played, late: true }, "Late");
  expect(() => register(late, "LATE")).toThrow();
  expect(() => register(next(late), "more")).toThrow();
  expect(() => manage(late, "Sky", "Removed")).toThrow();
  expect(() => manage(late, "Sky", "Rename", "zen")).toThrow();
  const hidden = manage(
    manage(manage(late, "Late", "Removed"), "Sky", "Rename", "Star"),
    "Star",
    "Hide",
  );
  expect(hidden.people[0].id).toBe(played.people[0].id);
  expect(restoreCup(hidden).qualifying[1].name).toBe("Player-1");
  expect(csv(hidden)).not.toContain("Star");
});
import { encode } from "../../src/challenge";
it("blocks active schedule export in the codec and unlocks after close", () => {
  const row = played.qualifying[0];
  expect(() => encode(row, "Touch")).toThrow();
  expect(() => encode(row, "Touch", played)).toThrow();
  expect(encode(row, "Touch", closed)).toContain("RA1.");
  const f = finish(final, "Sky", "F");
  expect(() => encode(f.final[0], "Touch", f)).toThrow();
});
it("imports legacy tournaments idempotently without inferred interruptions", () => {
  const legacy = {
    schema: 1,
    id: "cup",
    name: "Campus",
    limit: 2,
    places: 4,
    controls: "Touch",
    stage: "Completed",
    roster: played.roster,
    qualifying: played.qualifying,
    final: finish(finish(final, "Sky", "F"), "Zen", "G").final,
  };
  const migrated = restoreCup(legacy);
  expect(migrated.dnfs).toEqual([]);
  expect(migrated.final).toEqual(legacy.final);
  expect(restoreCup(JSON.parse(JSON.stringify(migrated)))).toEqual(migrated);
  expect(() => restoreCup({ ...legacy, schema: 3 })).toThrow();
  expect(() => restoreCup({ ...legacy, limit: 1 })).toThrow();
});
it("retains a live legacy qualifier and its scores through an upgrade", () => {
  const original = JSON.parse(JSON.stringify(played));
  const resumed = restoreCup(original);
  expect(resumed).toEqual(played);
  expect(seedFor(resumed)).toBe("arena/cup/v2/Touch/Q");
  expect(finish(resumed, "Sky", "four").qualifying).toHaveLength(4);
  expect(() => restoreCup({ ...original, scoringVersion: "v3" })).toThrow();
});
import { median, overall, score, sum } from "../../src/scoring";
import { official, verdict } from "../../src/event/model";
function unusual(c: Cup, id: string) {
  const seed = seedFor(c);
  const stats = [
    { ...empty(), hits: 8, miss: 28, times: Array(8).fill(25) },
    empty(),
    { ...empty(), miss: 45 },
  ];
  const points = stats.map((s, i) => score(i, s));
  return transition(reserve(c, "Sky", id), {
    type: "finish",
    result: {
      id,
      name: "Sky",
      version,
      complete: true,
      time: 1,
      seed,
      competition: seed,
      stats,
      points,
      total: sum(points),
      accuracy: overall(stats),
      median: median(stats[0].times),
      timeline: Array(90).fill(points[0]),
    },
  });
}
it("flagged qualification can freeze provisionally but cannot select finalists or confirm winners", () => {
  const frozen = next(unusual(q, "flag"));
  expect(() => next(frozen)).toThrow(/pending/);
  const a = {
    type: "review" as const,
    id: "flag",
    decision: "Approved" as const,
    reason: "Observed",
    at: 1,
  };
  expect(() => transition(frozen, { ...a, reason: " " })).toThrow();
  const finals = next(transition(frozen, a));
  const pending = unusual(finals, "f");
  expect(official(pending)).toBe(false);
  expect(() => next(pending)).toThrow(/pending/);
  const complete = next(transition(pending, { ...a, id: "f" }));
  expect(official(restoreCup(complete))).toBe(true);
  expect(leaders(complete)[0].name).toBe("Sky");
  expect(
    leaders(next(transition(pending, { ...a, id: "f", decision: "Rejected" }))),
  ).toEqual([]);
});
it("rejection preserves attempt and promotes next eligible qualifier", () => {
  const cup = unusual(finish(q, "Zen", "z"), "flag");
  const after = transition(cup, {
    type: "review",
    id: "flag",
    decision: "Rejected",
    reason: "Wrong controls",
    at: 2,
  });
  expect(remaining(after, "Sky")).toBe(1);
  expect(verdict(after, after.qualifying[1])).toBe("Rejected");
  expect(finalists(next(after))).toEqual(["Zen"]);
});
