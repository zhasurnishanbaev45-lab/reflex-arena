import { sum, playerKey, type Result } from "./scoring";
export const axes = ["Speed", "Accuracy", "Memory", "Decision", "Consistency"];
export const formulas = [
  "Median ring time · 250 ms or faster earns 100, 900 ms earns 0.",
  "Mean of the three round accuracies.",
  "Completed sequence tiles · 25 earns 100.",
  "Matched shapes out of 45.",
  "Mean absolute distance from median ring time · 0 ms earns 100, 325 ms earns 0. Requires two hits.",
];
const pct = (ratio: number) =>
  Math.round(Math.min(1, Math.max(0, ratio)) * 100);
export function metrics(r: Result) {
  const [signal, memory, decision] = r.stats;
  const median = r.median;
  const spread =
    median !== null && signal.times.length >= 2
      ? sum(signal.times.map((t) => Math.abs(t - median))) / signal.times.length
      : null;
  const values = [
    median === null ? null : pct((900 - median) / 650),
    r.accuracy,
    pct(memory.tiles / 25),
    pct(decision.hits / 45),
    spread === null ? null : pct(1 - spread / 325),
  ];
  const hits = sum(r.stats.map((s) => s.hits));
  return {
    values,
    spread,
    hits,
    misses: signal.miss + decision.miss,
    best: Math.max(...r.stats.map((s) => s.best)),
    style: signal.hits >= 2 && hits >= 5 ? classify(values) : undefined,
  };
}
const styles = [
  [
    "The Speedster",
    "Fast ring responses led this run.",
    "Return to center between rings to keep travel short.",
  ],
  [
    "The Sharpshooter",
    "Accuracy was your strongest dimension.",
    "On the next wave, pause to check the rule before tapping.",
  ],
  [
    "The Mastermind",
    "Completed memory sequences led the profile.",
    "Say the next sequence in pairs before repeating it.",
  ],
  [
    "The Strategist",
    "Shape selection led the profile.",
    "Scan left to right and stop at three matches.",
  ],
  [
    "The All-Rounder",
    "All five dimensions reached 60 and finished within 15 points.",
    "Try to close one more sequence while maintaining accuracy.",
  ],
];
export function classify(values: (number | null)[]) {
  if (values.some((x) => x === null)) return;
  const scores = values as number[];
  const low = Math.min(...scores),
    high = Math.max(...scores);
  const core = scores.slice(0, 4);
  const i = low >= 60 && high - low <= 15 ? 4 : core.indexOf(Math.max(...core));
  const [name, description, tip] = styles[i];
  return { name, description, tip };
}
export function historyFor(rows: Result[], r: Result) {
  let best = 0;
  const attempts = rows
    .filter(
      (x) =>
        !x.practice &&
        x.version === r.version &&
        x.competition === r.competition &&
        playerKey(x.name) === playerKey(r.name),
    )
    .sort((a, b) => a.time - b.time || a.id.localeCompare(b.id))
    .map((x) => ({
      id: x.id,
      time: x.time,
      total: x.total,
      accuracy: x.accuracy,
      median: x.median,
      consistency: metrics(x).values[4],
      best: (best = Math.max(best, x.total)),
      style: metrics(x).style?.name,
    }));
  return {
    attempts,
    average: attempts.length
      ? Math.round(sum(attempts.map((x) => x.accuracy)) / attempts.length)
      : null,
    trend:
      attempts.length > 1 ? attempts.at(-1)!.total - attempts[0].total : null,
  };
}
