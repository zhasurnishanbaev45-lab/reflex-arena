export const levels = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
  "Elite",
];
export function adjust(
  level: number,
  times: number[],
  miss: number,
  errors: number,
) {
  if (times.length + miss < 9) return level;
  const mean = times.reduce((n, x) => n + x, 0) / Math.max(times.length, 1);
  const spread =
    times.reduce((n, x) => n + Math.abs(x - mean), 0) /
    Math.max(times.length, 1);
  const accuracy = times.length / (times.length + errors + miss);
  if (accuracy >= 0.88 && mean <= 480 - level * 25 && spread <= 110)
    return Math.min(4, level + 1);
  if (accuracy < 0.6 || miss >= 4 || mean > 670 || spread > 220)
    return Math.max(0, level - 1);
  return level;
}
