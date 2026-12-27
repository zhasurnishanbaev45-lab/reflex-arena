import { review } from "../scoring/v3";
import {
  nickname,
  playerKey,
  rank,
  standings,
  valid,
  version,
  type Result,
} from "../scoring";
import { hasTimeline } from "../rival";
export const stages = [
  "Draft",
  "Registration",
  "Qualification",
  "Qualification closed",
  "Final",
  "Completed",
  "Archived",
] as const;
export const inputs = ["Mouse", "Touch", "Mouse + keys"];
export type Stage = (typeof stages)[number];
export const decisions = [
  "Withdrawn",
  "Disqualified",
  "No-show",
  "Removed",
] as const;
type Status = (typeof decisions)[number];
export type Config = {
  scoringVersion?: "v2" | "v3";
  late?: boolean;
  id: string;
  name: string;
  controls: string;
  limit: number;
  places: number;
};
export type Cup = Config & {
  schema: 2;
  people: { id: string; name: string; status?: Status; finalStatus?: Status }[];
  journal: Action[];
  dnfs: {
    person: string;
    id: string;
    name: string;
    stage: Stage;
    reason?: string;
    restoration?: { reason: string; at: number };
  }[];
  stage: Stage;
  roster: string[];
  qualifying: Result[];
  final: Result[];
  cancelled?: Exclude<Stage, "Archived" | "Completed">;
  seat?: { id: string; name: string; person: string };
};
export type Action =
  | {
      type: "review";
      id: string;
      decision: "Approved" | "Rejected";
      reason: string;
      at: number;
    }
  | { type: "advance"; from: Stage }
  | { type: "register"; name: string }
  | { type: "reserve"; name: string; id: string; seed: string }
  | { type: "release"; id: string; reason?: string }
  | { type: "restore"; id: string; reason: string; at: number }
  | { type: "finish"; result: Result }
  | {
      type: "manage";
      person: string;
      decision: Status | "Rename" | "Hide";
      reason: string;
      at: number;
      alias?: string;
    }
  | { type: "retire" };
function check(
  condition: unknown,
  message = "Invalid tournament data.",
): asserts condition {
  if (!condition) throw new Error(message);
}
export function create({
  id,
  name,
  controls,
  limit,
  places,
  scoringVersion = "v3",
  late = false,
}: Config): Cup {
  check(
    ["v2", "v3"].includes(scoringVersion) &&
      typeof late === "boolean" &&
      typeof id === "string" &&
      /^[a-z0-9-]{1,48}$/i.test(id) &&
      typeof name === "string" &&
      name.trim() &&
      name.length <= 40 &&
      !Array.from(name).some((x) => x.charCodeAt(0) < 32) &&
      inputs.includes(controls) &&
      [limit, places].every(
        (n) => Number.isSafeInteger(n) && n >= 1 && n <= 32,
      ),
    "Use a tournament name and counts from 1 to 32.",
  );
  return {
    schema: 2,
    ...(scoringVersion === "v3" ? { scoringVersion } : {}),
    people: [],
    late,
    journal: [],
    dnfs: [],
    id,
    name: name.trim(),
    controls,
    limit,
    places,
    stage: "Draft",
    roster: [],
    qualifying: [],
    final: [],
  };
}
export const finalStage = (c: Cup) =>
  ["Final", "Completed", "Archived"].includes(c.stage);
export const seedFor = (c: Cup, final = finalStage(c)) =>
  [
    "arena",
    c.id,
    c.scoringVersion ?? version,
    c.controls,
    final ? "F" : "Q",
  ].join("/");
export function verdict(c: Cup, r: Result) {
  const action = c.journal.find((a) => a.type === "review" && a.id === r.id);
  return action?.type === "review"
    ? action.decision
    : review(r.stats).length
      ? "Pending"
      : "Valid";
}
export const cleared = (c: Cup, r: Result) =>
  ["Approved", "Valid"].includes(verdict(c, r));
export const results = (c: Cup, final = finalStage(c)) =>
  [...(final ? c.final : c.qualifying)]
    .filter((r) => {
      const p = c.people.find((x) => x.name === r.name);
      return (
        verdict(c, r) !== "Rejected" &&
        p &&
        !p.status &&
        (!final || !p.finalStatus)
      );
    })
    .sort(rank);
export const unresolved = (c: Cup, final = finalStage(c)) =>
  results(c, final).some((r) => !cleared(c, r));
export const official = (c: Cup) =>
  !unresolved(c, false) && !unresolved(c, true);
export const leaders = (c: Cup, final = finalStage(c)) =>
  standings(results(c, final));
export const finalists = (c: Cup) =>
  leaders(c, false)
    .slice(0, c.places)
    .map((r) => r.name);
export function remaining(c: Cup, name: string) {
  const key = playerKey(name);
  const p = c.people.find((p) => playerKey(p.name) === key);
  if (!p || p.status || p.finalStatus) return 0;
  const final = finalStage(c);
  if (!(final ? finalists(c) : c.roster).some((n) => playerKey(n) === key))
    return 0;
  return (
    (final ? 1 : c.limit) -
    Number((c.seat && playerKey(c.seat.name) === key) || false) -
    c.dnfs.filter(
      (d) =>
        !d.restoration && (d.stage === "Final") === final && d.person === p.id,
    ).length -
    (final ? c.final : c.qualifying).filter((r) => playerKey(r.name) === key)
      .length
  );
}
export function transition(c: Cup, a: Action) {
  return step(c, a, false);
}
function step(c: Cup, a: Action, historical: boolean): Cup {
  if (a.type === "finish") {
    const existing = [...c.qualifying, ...c.final].find(
      (r) => r.id === a.result.id,
    );
    if (existing) {
      check(
        JSON.stringify(existing) === JSON.stringify(a.result),
        "Conflicting result.",
      );
      return c;
    }
  }
  check(a && typeof a === "object");
  const next = reduce(c, a, historical);
  check(next, "Unknown action.");
  return { ...next, journal: [...c.journal, a] };
}
function reduce(c: Cup, a: Action, historical = false): Cup {
  if (a.type === "release" || a.type === "finish") {
    check(
      c.seat && c.seat.id === (a.type === "release" ? a.id : a.result.id),
      "This attempt is no longer active.",
    );
    const next = { ...c };
    delete next.seat;
    if (a.type === "release") {
      check(
        a.reason === undefined ||
          ["Focus lost", "Quit or reset", "Station released"].includes(
            a.reason,
          ),
      );
      return {
        ...next,
        dnfs: [
          ...c.dnfs,
          {
            ...c.seat,
            stage: c.stage,
            ...(a.reason ? { reason: a.reason } : {}),
          },
        ],
      };
    }
    const r = a.result;
    check(
      r.name === c.seat.name &&
        valid(r) &&
        r.version === (c.scoringVersion ?? version) &&
        r.competition === seedFor(c) &&
        hasTimeline(r),
      "Incompatible result.",
    );
    return c.stage === "Final"
      ? { ...next, final: [...c.final, r] }
      : { ...next, qualifying: [...c.qualifying, r] };
  }
  check(!c.seat, "Finish or release the active attempt first.");
  switch (a.type) {
    case "review": {
      const row = (
        c.stage === "Final" ? [...c.final, ...c.qualifying] : c.qualifying
      ).find((x) => x.id === a.id);
      check(
        ["Qualification", "Qualification closed", "Final"].includes(c.stage) &&
          row &&
          verdict(c, row) === "Pending" &&
          ["Approved", "Rejected"].includes(a.decision) &&
          typeof a.reason === "string" &&
          a.reason.trim() &&
          a.reason.length <= 200 &&
          Number.isSafeInteger(a.at) &&
          a.at > 0,
        "Review requires a pending result and reason.",
      );
      if (c.stage === "Final" && c.qualifying.includes(row))
        check(
          a.decision === "Approved",
          "Frozen legacy qualifier. Stop event if the lineup is invalid.",
        );
      return c;
    }
    case "manage": {
      const p = c.people.find((p) => p.id === a.person);
      check(
        p &&
          !["Draft", "Completed", "Archived"].includes(c.stage) &&
          typeof a.reason === "string" &&
          a.reason.trim() &&
          a.reason.length <= 200 &&
          Number.isSafeInteger(a.at) &&
          a.at > 0,
        "Invalid operator decision.",
      );
      const decision = a.decision;
      if (decision === "Rename" || decision === "Hide") {
        let hidden = "Player-" + p.id;
        while (
          c.people.some(
            (x) => x !== p && playerKey(x.name) === playerKey(hidden),
          )
        )
          hidden += "_";
        const name = decision === "Hide" ? hidden : a.alias?.trim();
        check(
          typeof name === "string" &&
            nickname(name) &&
            !c.people.some(
              (x) => x !== p && playerKey(x.name) === playerKey(name),
            ),
          "Invalid or duplicate alias.",
        );
        const rename = <T extends { name: string }>(x: T) =>
          x.name === p.name ? { ...x, name } : x;
        return {
          ...c,
          people: c.people.map(rename),
          roster: c.roster.map((n) => (n === p.name ? name : n)),
          dnfs: c.dnfs.map(rename),
          qualifying: c.qualifying.map(rename),
          final: c.final.map(rename),
        };
      }
      check(decisions.includes(decision) && !p.status && !p.finalStatus);
      if (c.stage === "Final") {
        check(
          finalists(c).includes(p.name) &&
            decision !== "Removed" &&
            (decision === "Disqualified" ||
              !c.final.some((r) => r.name === p.name)),
          "Invalid finalist decision.",
        );
        return {
          ...c,
          people: c.people.map((x) =>
            x === p ? { ...p, finalStatus: decision } : x,
          ),
        };
      }
      check(
        decision !== "No-show" &&
          (decision !== "Removed" ||
            ![...c.qualifying, ...c.dnfs].some((r) => r.name === p.name)),
        "Cannot remove a player with attempts.",
      );
      return {
        ...c,
        people: c.people.map((x) => (x === p ? { ...p, status: decision } : x)),
        roster: c.roster.filter((n) => n !== p.name),
      };
    }
    case "restore": {
      const d = c.dnfs.find((d) => d.id === a.id);
      check(
        d &&
          !d.restoration &&
          d.stage === c.stage &&
          typeof a.reason === "string" &&
          a.reason.trim() &&
          a.reason.length <= 200 &&
          Number.isSafeInteger(a.at) &&
          a.at > 0,
        "Enter a reason for a current DNF.",
      );
      return {
        ...c,
        dnfs: c.dnfs.map((x) =>
          x === d
            ? { ...x, restoration: { reason: a.reason.trim(), at: a.at } }
            : x,
        ),
      };
    }
    case "retire":
      check(c.stage !== "Completed" && c.stage !== "Archived");
      return { ...c, stage: "Archived", cancelled: c.stage };
    case "register": {
      check(
        c.stage === "Registration" || (c.late && c.stage === "Qualification"),
        "Registration is closed.",
      );
      check(typeof a.name === "string");
      const name = a.name.trim();
      check(nickname(name), "Use 1–16 letters, digits, spaces, _ or -.");
      check(
        !c.people.some((x) => playerKey(x.name) === playerKey(name)),
        "Alias already registered.",
      );
      return {
        ...c,
        roster: [...c.roster, name],
        people: [...c.people, { id: String(c.people.length + 1), name }],
      };
    }
    case "reserve": {
      check(
        (c.stage === "Qualification" || c.stage === "Final") &&
          a.seed === seedFor(c),
        "This stage is closed. Refresh the lineup.",
      );
      check(typeof a.name === "string");
      const name = c.roster.find((x) => playerKey(x) === playerKey(a.name));
      check(
        name && remaining(c, name) > 0,
        "Not eligible or no attempts left.",
      );
      check(
        typeof a.id === "string" &&
          a.id.length &&
          !c.dnfs.some((d) => d.id === a.id) &&
          ![...c.qualifying, ...c.final].some((r) => r.id === a.id),
        "Duplicate attempt.",
      );
      return {
        ...c,
        seat: {
          id: a.id,
          name,
          person: c.people.find((p) => p.name === name)!.id,
        },
      };
    }
    case "advance": {
      check(
        c.stage === a.from && c.stage !== "Archived",
        "This stage has changed.",
      );
      if (
        !historical &&
        (c.stage === "Qualification closed" || c.stage === "Final")
      ) {
        check(official(c), "Resolve pending reviews before advancing.");
        if (c.stage === "Qualification closed")
          check(finalists(c).length, "No eligible finalists.");
      }
      if (c.stage === "Registration")
        check(c.roster.length, "Register at least one player.");
      if (c.stage === "Qualification")
        check(c.qualifying.length, "At least one finish is required.");
      if (c.stage === "Final")
        check(
          finalists(c).every(
            (name) =>
              c.final.some((r) => r.name === name) ||
              c.people.find((p) => p.name === name)?.finalStatus ||
              c.dnfs.some(
                (d) => d.name === name && d.stage === "Final" && !d.restoration,
              ),
          ),
          "Resolve every finalist before completing.",
        );
      return { ...c, stage: stages[stages.indexOf(c.stage) + 1] };
    }
  }
}

// Rebuild through the same guards as live play. No imported leader or seat is trusted.
export function restoreCup(value: unknown): Cup {
  const source = value as Cup;
  if (source?.schema === 2) {
    check(!source.seat && Array.isArray(source.journal));
    const rebuilt = source.journal.reduce(
      (c, a) => step(c, a, true),
      create({ ...source, scoringVersion: source.scoringVersion ?? "v2" }),
    );
    check(
      JSON.stringify(rebuilt) === JSON.stringify(source),
      "Backup does not match tournament history.",
    );
    return rebuilt;
  }
  check(
    (source as { schema: number })?.schema === 1 &&
      stages.includes(source.stage) &&
      !source.seat &&
      [source.roster, source.qualifying, source.final].every(Array.isArray),
  );
  if (source.cancelled !== undefined) {
    check(
      source.stage === "Archived" &&
        stages.slice(0, 5).includes(source.cancelled),
    );
    return transition(
      restoreCup({ ...source, stage: source.cancelled, cancelled: undefined }),
      { type: "retire" },
    );
  }
  let cup = create({
    ...source,
    scoringVersion: source.scoringVersion ?? "v2",
  });
  const advance = () => {
    cup = step(cup, { type: "advance", from: cup.stage }, true);
  };
  const play = (rows: Result[]) => {
    for (const result of rows) {
      cup = transition(cup, {
        type: "reserve",
        name: result.name,
        id: result.id,
        seed: result.seed,
      });
      cup = transition(cup, { type: "finish", result });
    }
  };
  if (source.stage !== "Draft") {
    advance();
    for (const name of source.roster) {
      check(typeof name === "string");
      cup = transition(cup, { type: "register", name });
    }
  }
  if (stages.indexOf(source.stage) >= 2) {
    advance();
    play(source.qualifying);
    if (stages.indexOf(source.stage) >= 3) advance();
    if (stages.indexOf(source.stage) >= 4) {
      advance();
      play(source.final);
    }
    if (stages.indexOf(source.stage) >= 5) advance();
    if (source.stage === "Archived") advance();
  }
  check(
    cup.roster.length === source.roster.length &&
      cup.qualifying.length === source.qualifying.length &&
      cup.final.length === source.final.length,
  );
  return cup;
}
export function csv(c: Cup) {
  const quote = (v: string | number) =>
    '"' +
    String(v)
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return [
    [
      "Event",
      "Stage",
      "Place",
      "Alias",
      "Score",
      "Accuracy (%)",
      "Median (ms)",
      "Run ID",
      "Participant ID",
      "Status",
    ],
    ...[false, true].flatMap((f) => {
      const best = leaders(c, f);
      return (f ? c.final : c.qualifying)
        .slice()
        .sort(rank)
        .map((r) => [
          c.name,
          f ? "Final" : "Qualification",
          best.findIndex((b) => b.id === r.id) + 1 || "",
          r.name,
          r.total,
          r.accuracy,
          r.median ?? "",
          r.id,
          c.people.find((p) => p.name === r.name)!.id,
          c.people.find((p) => p.name === r.name)?.status ||
            (f && c.people.find((p) => p.name === r.name)?.finalStatus) ||
            verdict(c, r),
        ]);
    }),
    ...c.people
      .filter((p) => p.status || p.finalStatus)
      .map((p) => [
        c.name,
        p.finalStatus ? "Final" : "Qualification",
        "",
        p.name,
        "",
        "",
        "",
        "",
        p.id,
        p.finalStatus || p.status || "",
      ]),
    ...c.dnfs.map((d) => [
      c.name,
      d.stage,
      "",
      d.name,
      "",
      "",
      "",
      d.id,
      c.people.find((p) => p.name === d.name)!.id,
      d.restoration ? "DNF restored" : "DNF",
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}
