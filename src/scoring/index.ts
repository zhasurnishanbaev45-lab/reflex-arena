import { scoreV3, ruleFor, type Input } from "./v3";
import { verified } from "./proof";
export const version = "v2";
export const names = ["Signal Rush", "Pattern Recall", "Decision Storm"];
export function random(seed: string) {
  let n = 2166136261;
  for (const char of seed) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export const empty = () => ({
  hits: 0,
  errors: 0,
  miss: 0,
  streak: 0,
  best: 0,
  times: [] as number[],
  longest: 0,
  tiles: 0,
  switches: [] as number[],
});
export type Stats = ReturnType<typeof empty> & { early?: number };
export function median(a: number[]) {
  const b = [...a].sort((x, y) => x - y);
  return b.length
    ? Math.round((b[b.length >> 1] + b[(b.length - 1) >> 1]) / 2)
    : null;
}
export const accuracy = (s: Stats) =>
  s.hits / Math.max(1, s.hits + s.errors + s.miss);
export function score(i: number, s: Stats) {
  if (
    ![0, 1, 2].includes(i) ||
    ![s.hits, s.errors, s.miss, s.tiles].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    s.times.some((x) => !Number.isFinite(x) || x < 0) ||
    !s.hits
  )
    return 0;
  const speed =
    i === 0
      ? s.times.reduce(
          (sum, t) => sum + Math.max(0, Math.min(1, (900 - t) / 650)),
          0,
        ) / s.hits
      : 1;
  const coverage = Math.min(
    1,
    i === 1 ? s.tiles / 25 : s.hits / (i === 0 ? 36 : 45),
  );
  return Math.max(
    0,
    Math.min(
      1000,
      Math.round(
        1000 * coverage * (0.55 + 0.25 * accuracy(s) + 0.2 * speed) -
          s.errors * (i === 1 ? 35 : 12) -
          s.miss * 3,
      ),
    ),
  );
}
export const tiers = [
  "Rookie",
  "Contender",
  "Challenger",
  "Elite",
  "Arena Champion",
];
export const thresholds = [0, 750, 1500, 2100, 2600];
export type Result = {
  scoringVersion?: string;
  controls?: string;
  events?: Input[];
  training?: number[];
  timeline?: number[];
  practice?: boolean;
  id: string;
  name: string;
  total: number;
  points: number[];
  accuracy: number;
  median: number | null;
  time: number;
  competition: string;
  seed: string;
  version: string;
  complete: true;
  stats: Stats[];
};
export const nickname = (n: string) =>
  /^[\p{L}\p{N}_ -]{1,16}$/u.test(n) && !!n.trim();
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export function valid(r: Result) {
  try {
    return (
      !!r &&
      (r.version === "v3"
        ? verified(r)
        : (r.version === version || r.version === "v1") &&
          (!r.scoringVersion || r.scoringVersion === r.version)) &&
      r.complete === true &&
      r.seed === r.competition &&
      !("practice" in r && r.practice) &&
      Array.isArray(r.stats) &&
      r.stats.length === 3 &&
      Number.isInteger(r.stats[1].hits) &&
      r.stats[1].hits >= 0 &&
      r.stats[0].hits + r.stats[0].miss === 36 &&
      r.stats[2].hits + r.stats[2].miss === 45 &&
      r.stats[1].longest <= 7 &&
      r.stats[1].hits <= 8 &&
      r.stats[1].tiles ===
        Array.from({ length: r.stats[1].hits }, (_, i) =>
          Math.min(7, i + 3),
        ).reduce((a, b) => a + b, 0) &&
      r.stats.every(
        (s, i) => s.times.length === s.hits + (i === 1 ? s.errors : 0),
      ) &&
      [r.name, r.id, r.competition, r.seed].every(
        (x) => typeof x === "string" && x.length > 0,
      ) &&
      nickname(r.name) &&
      Number.isSafeInteger(r.time) &&
      r.time > 0 &&
      r.time < 8.64e15 &&
      Array.isArray(r.points) &&
      r.points.length === 3 &&
      r.stats.every(
        (s, i) =>
          Object.keys(empty()).every((k) => {
            const v = s[k as keyof Stats];
            return k === "times" || k === "switches"
              ? Array.isArray(v) &&
                  v.every((t) => Number.isFinite(t) && t >= 0 && t <= 30000)
              : Number.isSafeInteger(v) &&
                  Number(v) >= 0 &&
                  Number(v) <= 100000;
          }) &&
          (r.version === "v3" ? scoreV3(i, s) : score(i, s)) === r.points[i],
      ) &&
      sum(r.points) === r.total &&
      median(r.stats[0].times) === r.median &&
      overall(r.stats) === r.accuracy
    );
  } catch {
    return false;
  }
}
export const overall = (a: Stats[]) =>
  Math.round((sum(a.map(accuracy)) * 100) / 3);
export function rank(a: Result, b: Result) {
  return (
    b.total - a.total ||
    b.accuracy - a.accuracy ||
    (a.median ?? Infinity) - (b.median ?? Infinity) ||
    a.time - b.time ||
    a.id.localeCompare(b.id)
  );
}

export const playerKey = (name: string) => name.trim().toLowerCase();

export function activeRuns(rows: Result[], competition: string) {
  return rows.filter(
    (r) => r.version === ruleFor(competition) && r.competition === competition,
  );
}

// Storage returns rank order. Filtering by competition or day preserves it.
export function standings(rows: Result[]) {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = playerKey(r.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
