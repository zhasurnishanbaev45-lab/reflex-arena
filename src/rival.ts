import { ruleFor } from "./scoring/v3";
import { rank, type Result } from "./scoring";

export type Rival = Pick<Result, "name" | "id"> & { timeline: number[] };

// Old entries remain rankable. Never infer a timeline from aggregate stats.
export function hasTimeline(r: Result): r is Result & Rival {
  const samples = r.timeline;
  return (
    Array.isArray(samples) &&
    samples.length === 90 &&
    samples.every(
      (x, i) =>
        Number.isInteger(x) && x >= 0 && x <= 1000 * (1 + Math.floor(i / 30)),
    ) &&
    samples[29] === r.points[0] &&
    samples[59] === r.points[0] + r.points[1] &&
    samples[89] === r.total
  );
}
export function bestRival(
  rows: Result[],
  competition: string,
): Rival | undefined {
  const best = rows
    .filter(
      (r) =>
        r.complete &&
        !r.practice &&
        r.version === ruleFor(competition) &&
        r.competition === competition &&
        r.seed === competition,
    )
    .filter(hasTimeline)
    .sort(rank)[0];
  if (best) return { id: best.id, name: best.name, timeline: best.timeline };
}
export function rivalScore(r: Rival, seconds: number) {
  return r.timeline[Math.min(90, Math.floor(seconds)) - 1] ?? 0;
}

export function leadChanges(points: number[], r: Rival) {
  let last = 0,
    changes = 0;
  points.forEach((p, i) => {
    const direction = Math.sign(p - r.timeline[i]);
    if (direction && last && direction !== last) changes++;
    if (direction) last = direction;
  });
  return changes;
}
