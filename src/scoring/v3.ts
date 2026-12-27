import type { Stats, Result } from "./index";
export type Rules = "v2" | "v3";
export type Input = [
  round: number,
  ms: number,
  x: number,
  y: number,
  key: number,
];
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function percentile(values: number[], fraction: number) {
  if (!values.length) return null;
  const a = [...values].sort((x, y) => x - y);
  const i = (a.length - 1) * clamp(fraction);
  return a[Math.floor(i)] + (a[Math.ceil(i)] - a[Math.floor(i)]) * (i % 1);
}
export function deviation(a: number[]) {
  const m = percentile(a, 0.5);
  return m === null || a.length < 2
    ? null
    : a.reduce((n, x) => n + Math.abs(x - m), 0) / a.length;
}
export function scoreV3(i: number, s: Stats, weight = 0.38) {
  if (
    ![0, 1, 2].includes(i) ||
    !s ||
    !Number.isFinite(weight) ||
    ![s.hits, s.miss, s.errors, s.tiles, s.early ?? 0].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    !s.hits ||
    !Array.isArray(s.times) ||
    s.times.some((t) => !Number.isFinite(t) || t < 0 || t > 30000) ||
    s.times.length !== s.hits + (i === 1 ? s.errors : 0) ||
    s.hits + s.miss > [36, 8, 45][i]
  )
    return 0;
  const coverage = i === 1 ? s.tiles / 46 : s.hits / (i === 0 ? 36 : 45);
  if (
    coverage > 1 ||
    (i === 1 && s.tiles !== [0, 3, 7, 12, 18, 25, 32, 39, 46][s.hits])
  )
    return 0;
  const precision = s.hits / (s.hits + s.errors + s.miss);
  const window = i === 0 ? 930 : 2000;
  const speed =
    i === 1
      ? 1
      : s.times.reduce((a, t) => a + clamp(1 - t / window), 0) / s.hits;
  const variability = i === 0 ? (deviation(s.times) ?? 0) / 930 : 0;
  const quality =
    1 - 0.18 * (1 - precision) - weight * (1 - speed) - 0.16 * variability;
  return Math.min(
    1000,
    Math.max(
      0,
      Math.round(
        1000 * coverage * quality -
          s.errors * (i === 1 ? 26 : 14) -
          10 * (s.early ?? 0),
      ),
    ),
  );
}
export function review(stats: Stats[]) {
  const a = stats[0].times;
  const flags: string[] = [];
  if (a.length >= 8 && new Set(a).size <= 2)
    flags.push("Repeated ring timings");
  if (a.filter((t) => t < 40).length >= 5)
    flags.push("Repeated near-onset hits");
  if (stats.some((s) => s.errors + (s.early ?? 0) >= 100))
    flags.push("High input volume");
  return flags;
}
export function ruleFor(seed: string): Rules {
  return /^(arena\/[\w-]+\/v3\/|.* · v3(?: · (?:Heat [^·]+|Open) · S\d+)?$)/u.test(
    seed,
  )
    ? "v3"
    : "v2";
}
export function status(r: Result) {
  return !r.complete
    ? "INCOMPLETE"
    : review(r.stats).length
      ? "FLAGGED"
      : "VALID";
}
