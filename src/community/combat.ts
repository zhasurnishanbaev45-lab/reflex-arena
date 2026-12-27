import { random } from "../scoring";
export type Phase = 1 | 2 | 3;
export type Tap = [number, number, "mouse" | "touch" | "key"];
export const duration = 51000;
export const phases = ["Shield System", "System Breach", "Overdrive"];
export const rounds = ["Shield Break", "Core Pattern", "Final Surge"];
export const symbols = ["◆", "▲", "●", "✚"];
export function schedule(seed: string, phase: Phase) {
  const rng = random(seed);
  return Array.from({ length: 23 }, (_, i) => {
    const round = i < 10 ? 0 : i < 13 ? 1 : 2;
    const start =
      round === 0
        ? 2000 + i * 1500
        : round === 1
          ? 19000 + (i - 10) * 5000
          : 36000 + (i - 13) * 1500;
    const nodes = [0, 1, 2, 3, 4, 5];
    const order = Array.from(
      { length: round === 1 ? (phase === 2 ? 4 : 3) : 1 },
      () => nodes.splice(Math.floor(rng() * nodes.length), 1)[0],
    );
    const mark = Math.floor(rng() * 4);
    const faces = Array.from({ length: 6 }, (_, j) =>
      j === order[0]
        ? symbols[mark]
        : rng() < 0.4
          ? "×"
          : symbols[(mark + 1 + Math.floor(rng() * 3)) % 4],
    );
    const ready =
      start +
      (round === 0
        ? 150 + Math.floor(rng() * 350)
        : round === 1
          ? order.length * 500
          : 0);
    return {
      round,
      start,
      ready,
      end:
        start +
        (round === 1
          ? 5000
          : round === 2
            ? 1400 - (i - 13) * 40 - (phase === 3 ? 180 : 0)
            : 1500),
      order,
      faces,
      goal: symbols[mark],
    };
  });
}
export type Wave = ReturnType<typeof schedule>[number];
export function replay(waves: Wave[], trace: Tap[]) {
  let last = -1,
    errors = 0,
    speed = 0,
    correct = 0;
  const hits = [0, 0, 0],
    times: number[] = [],
    steps = waves.map(() => 0);
  if (!Array.isArray(trace) || trace.length > 512)
    throw Error("Invalid evidence");
  for (const tap of trace) {
    const [t, node, input] = tap;
    if (
      !Array.isArray(tap) ||
      tap.length !== 3 ||
      !Number.isSafeInteger(t) ||
      t < last ||
      t < 0 ||
      t >= duration ||
      !Number.isInteger(node) ||
      node < 0 ||
      node > 5 ||
      !["mouse", "touch", "key"].includes(input)
    )
      throw Error("Invalid action");
    last = t;
    const i = waves.findIndex((w) => w.start <= t && t < w.end),
      w = waves[i];
    if (!w || t < w.ready || steps[i] < 0 || w.order[steps[i]] !== node) {
      errors++;
      if (w && steps[i] < w.order.length) steps[i] = -1;
      continue;
    }
    correct++;
    if (++steps[i] === w.order.length) {
      hits[w.round]++;
      if (w.round !== 1) {
        times.push(t - w.ready);
        speed += Math.max(0, 20 - Math.floor((t - w.ready) / 50));
      }
    }
  }
  const objectives = hits[0] + hits[1] + hits[2];
  const accuracy = Math.floor((100 * correct) / Math.max(1, trace.length));
  const score = Math.max(
    0,
    40 * (hits[0] + hits[2]) + 100 * hits[1] + speed - errors * 15,
  );
  const damage =
    objectives >= 2 && accuracy >= 45
      ? Math.floor((score * (100 + accuracy)) / 200)
      : 0;
  const flags = [];
  if (times.filter((t) => t < 60).length >= 4) flags.push("Near onset");
  if (times.length >= 8 && new Set(times).size <= 2)
    flags.push("Repeated timing");
  if (trace.length >= 80) flags.push("High volume");
  const role =
    objectives < 4
      ? "Unassigned"
      : hits[0] >= 8 && speed >= times.length * 14
        ? "Striker"
        : hits[1] === 3
          ? "Analyst"
          : hits[2] >= 8
            ? "Tactician"
            : accuracy >= 90
              ? "Sentinel"
              : "Operator";
  return {
    score,
    damage,
    hits,
    accuracy,
    role,
    flags,
    steps,
    errors,
    objectives,
  };
}

export const scale = 700;
