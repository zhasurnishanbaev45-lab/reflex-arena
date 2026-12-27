import { playerKey, type Result } from "../scoring";
import { parseHeat } from "../heats";
import type { Battle } from "./model";
export type Sample = { group: string; time: number; points: number };
export function samples(name: string, runs: Result[], events: Battle[]) {
  const key = playerKey(name);
  const data: Sample[] = [];
  for (const r of runs) {
    if (
      r.practice ||
      playerKey(r.name) !== key ||
      !["v2", "v3"].includes(r.version)
    )
      continue;
    const heat = parseHeat(r.competition);
    if (!heat || (r.controls && heat.controls !== r.controls)) continue;
    data.push({
      group: ["Standard ranked", r.version, "Fixed", heat.controls].join(" · "),
      time: r.time,
      points: r.total,
    });
  }
  for (const b of events)
    for (const row of b.rows) {
      if (
        playerKey(row.name) !== key ||
        !["Valid", "Approved"].includes(row.status)
      )
        continue;
      data.push({
        group: [
          b.id === "express" ? "Express" : "Boss",
          row.rules,
          "Phase " + row.phase,
          "Any",
        ].join(" · "),
        time: row.at,
        points: row.score,
      });
    }
  return data;
}
