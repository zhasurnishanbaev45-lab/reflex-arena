import { nickname, playerKey } from "../scoring";
import { duration, replay, schedule, type Phase, type Tap } from "./combat";
export type Config = {
  id: string;
  name: string;
  max: number;
  expected: number;
  policy: "Automatic" | "Review all";
  created: number;
};
type Stamp = { at: number };
export type Seat = {
  id: string;
  name: string;
  phase: Phase;
  rules: "Core-1" | "Express-1";
  started: number;
};
export type Finish = Stamp & {
  type: "finish";
  id: string;
  trace: Tap[];
  recovery?: string;
};
export type Action =
  | Finish
  | (Stamp &
      (
        | { type: "start" | "pause" | "resume" | "archive" }
        | { type: "join"; id: string; name: string }
        | { type: "recover"; id: string; reason: string }
        | { type: "reset"; reason: string }
        | { type: "approve" | "reject" | "reverse"; id: string; reason: string }
      ));
export type Row = Seat &
  Omit<ReturnType<typeof replay>, "steps"> & {
    at: number;
    accepted: number;
    status: "Pending" | "Valid" | "Rejected" | "Approved" | "Reversed";
  };
export type Battle = Config & {
  schema: 1;
  boss: "TEMPEST CORE";
  rules: "Core-1" | "Express-1";
  hp: number;
  phase: Phase;
  state: "Created" | "Active" | "Paused" | "Victory" | "Archived";
  started?: number;
  ended?: number;
  finisher?: string;
  seat?: Seat;
  rows: Row[];
  journal: Action[];
  crossings: { phase: Phase; id: string }[];
};
function check(v: unknown, msg = "Invalid battle data"): asserts v {
  if (!v) throw Error(msg);
}
const identifier = (s: string) =>
  typeof s === "string" && /^[a-z0-9-]{1,64}$/i.test(s);
const timestamp = (t: number) =>
  Number.isSafeInteger(t) && t > 0 && t < 8640000000000000;
export function createBattle({
  id,
  name,
  max,
  expected,
  policy,
  created,
}: Config): Battle {
  check(
    identifier(id) &&
      typeof name === "string" &&
      name.trim() &&
      name.length <= 40 &&
      Number.isSafeInteger(max) &&
      max >= 1 &&
      max <= 10000000 &&
      Number.isInteger(expected) &&
      expected >= 1 &&
      expected <= 5000 &&
      ["Automatic", "Review all"].includes(policy) &&
      timestamp(created),
    "Check name, HP and attendance",
  );
  const express = id === "express";
  return {
    id,
    name,
    max,
    expected,
    policy,
    created,
    schema: 1,
    boss: "TEMPEST CORE",
    rules: express ? "Express-1" : "Core-1",
    hp: max,
    phase: 1,
    state: express ? "Active" : "Created",
    rows: [],
    journal: [],
    crossings: [],
  };
}
export const express = () =>
  createBattle({
    id: "express",
    name: "Express",
    max: 1,
    expected: 1,
    policy: "Automatic",
    created: 1,
  });
export const wavesFor = (seat: Seat) =>
  schedule(seat.rules === "Express-1" ? "Express-1" : seat.id, seat.phase);
export const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function change(b: Battle, a: Action): Battle {
  const solo = b.id === "express";
  if (
    a.type === "recover" ||
    a.type === "reset" ||
    a.type === "approve" ||
    a.type === "reject" ||
    a.type === "reverse"
  )
    check("reason" in a, "Reason required");
  check(timestamp(a.at));
  if (
    a.type === "finish" ||
    a.type === "approve" ||
    a.type === "reject" ||
    a.type === "reverse"
  ) {
    const old = b.journal.find(
      (x) => x.type === a.type && "id" in x && x.id === a.id,
    );
    if (old) {
      check(a.type !== "finish" || same(old, a), "Conflicting result");
      return b;
    }
  }
  check(b.state !== "Archived", "Archive is sealed");
  const n = { ...b, journal: [...b.journal, a] };
  const active = b.state === "Active";
  if ("reason" in a)
    check(
      typeof a.reason === "string" && a.reason.trim() && a.reason.length <= 200,
      "Reason required",
    );
  if (b.seat)
    check(
      ["finish", "recover"].includes(a.type),
      "Resolve current player first",
    );
  function credit(row: Row) {
    if (solo) return;
    row.accepted = Math.min(b.hp, row.damage);
    n.hp -= row.accepted;
    for (const phase of [2, 3] as const)
      if (n.phase < phase && n.hp * 10 <= b.max * (phase === 2 ? 7 : 3)) {
        n.phase = phase;
        n.crossings = [...n.crossings, { phase, id: row.id }];
      }
    if (!n.hp) {
      n.state = "Victory";
      n.ended = a.at;
      n.finisher = row.id;
    }
  }
  switch (a.type) {
    case "start":
      check(b.state === "Created");
      n.state = "Active";
      n.started = a.at;
      break;
    case "pause":
      check(active && !solo);
      n.state = "Paused";
      break;
    case "resume":
      check(b.state === "Paused");
      n.state = "Active";
      break;
    case "join":
      check(
        active &&
          identifier(a.id) &&
          !b.journal.some((x) => x.type === "join" && x.id === a.id) &&
          typeof a.name === "string" &&
          nickname(a.name) &&
          a.name === a.name.trim(),
        "Use 1–16 letters, numbers, spaces, _ or -",
      );
      n.seat = {
        id: a.id,
        name: a.name,
        started: a.at,
        phase: b.phase,
        rules: b.rules,
      };
      break;
    case "finish": {
      check(
        active &&
          b.seat &&
          b.seat.id === a.id &&
          a.at >= b.seat.started + duration,
        "Incomplete or stale session",
      );
      if (a.recovery !== undefined)
        check(
          typeof a.recovery === "string" &&
            a.recovery.trim() &&
            a.recovery.length <= 200,
        );
      const result = replay(wavesFor(b.seat), a.trace);
      const pending =
        a.recovery || result.flags.length || b.policy === "Review all";
      const row: Row = {
        ...b.seat,
        score: result.score,
        hits: result.hits,
        errors: result.errors,
        role: result.role,
        accuracy: result.accuracy,
        objectives: result.objectives,
        flags: result.flags,
        damage: result.damage,
        at: a.at,
        accepted: 0,
        status: pending ? "Pending" : "Valid",
      };
      if (!pending) credit(row);
      n.rows = [...b.rows, row];
      delete n.seat;
      break;
    }
    case "approve":
    case "reject":
    case "reverse": {
      check("reason" in a);
      const r = b.rows.find((r) => r.id === a.id);
      check(r, "Unknown contribution");
      const row = { ...r };
      if (a.type === "reverse") {
        check(
          !b.finisher && ["Valid", "Approved"].includes(row.status),
          "Victory is sealed",
        );
        n.hp += row.accepted;
        row.accepted = 0;
        row.status = "Reversed";
      } else {
        check(row.status === "Pending");
        row.status = a.type === "approve" ? "Approved" : "Rejected";
        if (a.type === "approve") {
          check(active, "Resume before approval. Victory is sealed.");
          credit(row);
        }
      }
      n.rows = b.rows.map((x) => (x === r ? row : x));
      break;
    }
    case "recover":
      check(b.seat && b.seat.id === a.id && "reason" in a);
      delete n.seat;
      break;
    case "reset":
      check(!solo && !b.finisher && "reason" in a);
      n.ended = a.at;
      n.state = "Archived";
      break;
    case "archive":
      check(
        b.finisher && !b.rows.some((r) => r.status === "Pending"),
        "Resolve pending entries first",
      );
      n.state = "Archived";
      break;
    default:
      throw Error("Unknown action");
  }
  return n;
}
export function restoreBattle(value: unknown) {
  const b = value as Battle;
  check(b.schema === 1 && Array.isArray(b.journal));
  const rebuilt = b.journal.reduce(
    change,
    b.id === "express" ? express() : createBattle(b),
  );
  check(same(b, rebuilt), "Battle does not match journal");
  return rebuilt;
}
export function leaders(b: Battle) {
  const totals = new Map<string, { name: string; damage: number }>();
  for (const r of b.rows)
    if (r.accepted) {
      const k = playerKey(r.name);
      totals.set(k, {
        name: r.name,
        damage: (totals.get(k)?.damage ?? 0) + r.accepted,
      });
    }
  return [...totals.values()].sort((a, b) => b.damage - a.damage);
}
