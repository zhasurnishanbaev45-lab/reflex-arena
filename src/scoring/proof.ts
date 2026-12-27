import { Engine } from "../game/engine";
import type { Result } from "./index";
import { ruleFor } from "./v3";

export function verified(r: Result) {
  if (
    r.training !== undefined ||
    typeof r.seed !== "string" ||
    r.seed.length > 256 ||
    r.scoringVersion !== "v3" ||
    ruleFor(r.seed) !== "v3" ||
    !Array.isArray(r.events) ||
    r.events.length > 4096
  )
    return false;
  const match =
    /^arena\/[\w-]+\/v3\/(Mouse|Touch|Mouse \+ keys)\/[QF]$/.exec(r.seed) ??
    /^.{1,32} · \d{4}-\d\d-\d\d · (Mouse|Touch|Mouse \+ keys) · v3(?: · (?:Heat [^·]+|Open) · S\d+)?$/u.exec(
      r.seed,
    );
  if (!match || match[1] !== r.controls) return false;
  const e = new Engine(r.seed, 0, 3, "v3");
  let previous = -1;
  for (const input of r.events) {
    if (
      !Array.isArray(input) ||
      input.length !== 5 ||
      !input.every(Number.isFinite)
    )
      return false;
    const [round, t, x, y, key] = input;
    const now = 3000 + round * 33000 + t;
    if (
      !Number.isInteger(round) ||
      round < 0 ||
      round > 2 ||
      !Number.isInteger(t) ||
      t < 0 ||
      t >= 30000 ||
      now < previous ||
      x < 0 ||
      x > 600 ||
      y < 0 ||
      y > 480 ||
      !Number.isInteger(key) ||
      key < -1 ||
      key > 8 ||
      key >= 0 !== (round > 0 && r.controls === "Mouse + keys")
    )
      return false;
    previous = now;
    while (e.round < round) e.tick(33000 + 33000 * e.round);
    e.hit(x, y, now, key < 0 ? undefined : key);
  }
  for (let i = e.round; i < 3; i++) e.tick(33000 + 33000 * i);
  return (
    JSON.stringify(e.stats) === JSON.stringify(r.stats) &&
    JSON.stringify(e.timeline) === JSON.stringify(r.timeline)
  );
}
