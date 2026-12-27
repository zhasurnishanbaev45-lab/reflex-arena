import { useState, useEffect } from "react";
import { records } from "../storage";
import { trainingHistory } from "../trainingHistory";
import { useBattles } from "./store";
import { samples } from "./samples";
import type { Result } from "../scoring";
function Trends({ name }: { name: string }) {
  const [runs, set] = useState<Result[]>([]),
    [selected, pick] = useState(""),
    [warning, warn] = useState("");
  const { all, error } = useBattles();
  useEffect(() => {
    records()
      .then(set)
      .catch(() => warn("Ranked history unavailable"));
  }, []);
  const data = samples(name, runs, all);
  for (const x of trainingHistory(name))
    data.push({
      time: x.time,
      points: x.score,
      group: "Training · v3 · Adaptive · Any",
    });
  const groups = [...new Set(data.map((d) => d.group))];
  const current = groups.includes(selected) ? selected : groups[0];
  const rows = data
    .filter((d) => d.group === current)
    .sort((a, b) => a.time - b.time);
  return (
    <>
      {(warning || error) && <p>{warning || error}</p>}
      {groups.length > 0 && (
        <select
          aria-label="Mode, rules, difficulty and input"
          value={current}
          onChange={(e) => pick(e.target.value)}
        >
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      )}
      <p>
        Local alias · different dates and schedules. Tournament attempts stay in
        their own event.
      </p>
      <p>
        {rows.length < 2
          ? "Need two comparable finishes."
          : rows.length +
            " finishes · first to latest " +
            (rows.at(-1)!.points - rows[0].points) +
            " pts. Schedules vary."}
      </p>
      {rows.slice(-5).map((x, i) => (
        <p key={i}>
          {new Date(x.time).toLocaleString()} · {x.points} pts
        </p>
      ))}
    </>
  );
}
export function Progress({ name }: { name: string }) {
  const [open, show] = useState(false);
  return (
    <details className="share" onToggle={(e) => show(e.currentTarget.open)}>
      <summary>Personal progress · across dates</summary>
      {open && <Trends name={name} />}
    </details>
  );
}
