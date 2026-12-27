import { useEffect, useState } from "react";
import { Crown, Radio } from "lucide-react";
import { standings, type Result } from "./scoring";
import { parseHeat } from "./heats";
export function Podium({
  rows,
  competition,
  eventTitle,
}: {
  rows: Result[];
  competition: string;
  eventTitle?: string;
}) {
  const config = parseHeat(competition),
    leader = rows[0];
  const [announced, set] = useState("");
  useEffect(() => {
    function finish(ev: StorageEvent) {
      if (ev.key === "finishedRun" && ev.newValue) set(ev.newValue);
    }
    window.addEventListener("storage", finish);
    return () => window.removeEventListener("storage", finish);
  }, []);
  useEffect(() => {
    if (announced) {
      const id = setTimeout(() => set(""), 6500);
      return () => clearTimeout(id);
    }
  }, [announced]);
  const record =
    leader && leader.id === announced && leader.total > (rows[1]?.total ?? -1);
  const recent = [...rows].sort((a, b) => b.time - a.time).slice(0, 4);
  return (
    <div className="podium">
      <div className="eventLine">
        <h2>{eventTitle ?? config?.event ?? competition}</h2>
        <small>
          <Radio />
          {eventTitle
            ? "LIVE ARENA"
            : (config?.heat || "Open heat") +
              " · S" +
              ((config?.rotation ?? 0) + 1)}
        </small>
      </div>
      <div className="broadcast">
        <section>
          <h3>
            Top 10 <span>{rows.length} completed sessions</span>
          </h3>
          {!rows.length && <p>Waiting for the first ranked finish.</p>}
          {standings(rows)
            .slice(0, 10)
            .map((r, i) => (
              <div className="place" key={r.id}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <b>{r.name}</b>
                <span>{r.accuracy}%</span>
                <strong>{r.total}</strong>
              </div>
            ))}
        </section>
        <section>
          <div
            className={"champ " + (record ? "record" : "")}
            aria-live="polite"
          >
            <small>
              <Crown />
              {record ? "New record!" : "Current champion"}
            </small>
            <b>{leader?.name ?? "Unclaimed"}</b>
            <strong>
              {leader?.total ?? "—"} <span>/ 3000</span>
            </strong>
          </div>
          <h3>Recent finishes</h3>
          {recent.map((r) => (
            <div className="place recent" key={r.id}>
              <b>{r.name}</b>
              <strong>{r.total}</strong>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
