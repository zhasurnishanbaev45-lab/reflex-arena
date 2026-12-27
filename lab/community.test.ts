import { test, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { random } from "../src/scoring";
import { createBattle, change, wavesFor } from "../src/community/model";
import type { Tap } from "../src/community/combat";
import { scale } from "../src/community/combat";
const profiles = [
  ["Beginner", 650, 0.65, 20],
  ["Casual", 530, 0.76, 22],
  ["Average", 420, 0.86, 23],
  ["Experienced", 315, 0.95, 10],
  ["Expert", 225, 0.99, 5],
  ["Fast inaccurate", 190, 0.62, 5],
  ["Slow accurate", 690, 0.97, 5],
  ["Spam", 0, 0, 3],
  ["Abandon", 0, 0, 4],
  ["Automation", 30, 1, 3],
] as const;
const mean = (a: number[]) =>
  Math.round((a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)) * 100) /
  100;
function distribution(a: number[]) {
  a.sort((x, y) => x - y);
  return {
    n: a.length,
    positive: a.filter((x) => x > 0).length,
    mean: mean(a),
    p10: a[Math.floor(0.1 * a.length)],
    median: a[Math.floor(0.5 * a.length)],
    p90: a[Math.floor(0.9 * a.length)],
  };
}
test("500 mixed events using production replay and reducer", () => {
  const output = [];
  const per = profiles.map(() => [] as number[]);
  for (const expected of [10, 25, 50, 100, 250]) {
    let flagged = 0,
      duplicates = 0,
      expert = 0,
      total = 0,
      crossings = 0;
    const wins: number[] = [],
      amounts: number[] = [];
    for (let trial = 0; trial < 100; trial++) {
      const rng = random("community-" + expected + "-" + trial);
      let b = change(
        createBattle({
          id: "lab",
          created: 1,
          name: "Lab",
          expected,
          max: expected * scale,
          policy: "Automatic",
        }),
        { type: "start", at: 2 },
      );
      for (let i = 0; i < expected; i++) {
        let p = 0,
          n = rng() * 100;
        while (n >= profiles[p][3]) n -= profiles[p++][3];
        const [name, delay, chance] = profiles[p],
          id = "s-" + expected + "-" + trial + "-" + i,
          at = 100000 * (i + 1);
        b = change(b, { type: "join", name, id, at });
        if (name === "Abandon") {
          b = change(b, { type: "recover", id: id, reason: "Left", at });
          per[p].push(0);
          amounts.push(0);
          continue;
        }
        const trace: Tap[] = [];
        if (name === "Spam") {
          for (let t = 0; t < 51000; t += 110)
            trace.push([t, Math.floor(rng() * 6), "mouse"]);
        } else
          for (const w of wavesFor(b.seat!)) {
            let t = w.ready;
            for (const node of w.order) {
              t += Math.round(
                delay *
                  (name === "Automation" ? 1 : 0.75 + 0.5 * rng()) *
                  (w.round === 1 ? 0.65 : 1),
              );
              if (t >= w.end) break;
              const ok = rng() < chance;
              trace.push([t, ok ? node : (node + 1) % 6, "mouse"]);
              if (!ok) break;
            }
          }
        const f = { type: "finish" as const, id, trace, at: at + 51000 };
        b = change(b, f);
        if (change(b, f) !== b) throw Error("Duplicate changed state");
        duplicates++;
        const row = b.rows.at(-1)!;
        if (row.status === "Pending") {
          flagged++;
          if (row.accepted) throw Error("Pending credited");
        }
        if ((name === "Spam" || name === "Automation") && row.accepted)
          throw Error("Unexpected credit");
        total += row.accepted;
        if (name === "Expert") expert += row.accepted;
        per[p].push(row.accepted);
        amounts.push(row.accepted);
        if (b.finisher) {
          wins.push(i + 1);
          break;
        }
      }
      expect(b.hp).toBeGreaterThanOrEqual(0);
      expect(b.crossings.length).toBe(
        new Set(b.crossings.map((x) => x.phase)).size,
      );
      crossings += b.crossings.length;
    }
    output.push({
      expected,
      hp: expected * scale,
      wins: wins.length,
      unfinished: 100 - wins.length,
      meanToWin: mean(wins),
      expertPct: Math.round((expert / total) * 1000) / 10,
      flagged,
      duplicates,
      crossings,
      ...distribution(amounts),
    });
  }
  console.table(output);
  writeFileSync(
    "docs/community.json",
    JSON.stringify(
      {
        scale,
        events: output,
        profiles: profiles.map(([name, delay, chance, weight], i) => ({
          name,
          delay,
          chance,
          weight,
          ...distribution(per[i]),
        })),
      },
      null,
      2,
    ) + "\n",
  );
}, 120000);
