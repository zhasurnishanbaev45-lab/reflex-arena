import { useState } from "react";
import { axes, formulas, metrics, historyFor } from "./profile";
import type { Result } from "./scoring";
export function Profile({ r }: { r: Result }) {
  const [axis, pick] = useState(0);
  const { values, spread, hits, misses, best, style } = metrics(r);
  return (
    <div className="profile">
      <small>REFLEX PROFILE</small>
      <label>
        <select
          aria-label="Explore profile"
          value={axis}
          onChange={(e) => pick(+e.target.value)}
        >
          {axes.map((a, i) => (
            <option key={a} value={i}>
              {a}
            </option>
          ))}
        </select>
        <strong>
          {values[axis] === null ? "N/A" : values[axis] + " / 100"}
        </strong>
      </label>
      <p>{formulas[axis]}</p>
      <div className="telemetry">
        {[
          ["Successes", hits],
          ["Best streak", best],
          ["Missed", misses],
          ["Median", r.median === null ? "N/A" : r.median + " ms"],
          ["Spread", spread === null ? "N/A" : Math.round(spread) + " ms"],
          ["Errors", r.stats.reduce((a, s) => a + s.errors, 0)],
        ].map(([key, value]) => (
          <span key={key}>
            {key}
            <b>{value}</b>
          </span>
        ))}
      </div>
      {style && (
        <p>
          <b>{style.name}</b> · {style.description} {style.tip}
        </p>
      )}
    </div>
  );
}
export function History({
  rows,
  r,
  controls,
}: {
  rows: Result[];
  r: Result;
  controls: string;
}) {
  const { attempts, average, trend } = historyFor(rows, r);
  return (
    <details className="share">
      <summary>Alias history · {attempts.length} attempts</summary>
      <p>Local, unverified alias · {controls} · This ranked competition only</p>
      <p>
        Mean accuracy {average ?? "N/A"}% · First to latest{" "}
        {trend === null ? "N/A" : (trend > 0 ? "+" : "") + trend + " pts"}
      </p>
      <p>
        Recent mean ·{" "}
        {attempts.length
          ? Math.round(
              attempts.slice(-5).reduce((total, x) => total + x.total, 0) /
                Math.min(attempts.length, 5),
            )
          : "N/A"}{" "}
        pts
      </p>
      {attempts.slice(-10).map((a, i) => (
        <article key={a.id}>
          <span>
            #{Math.max(0, attempts.length - 10) + i + 1} ·{" "}
            {new Date(a.time).toLocaleDateString()}
            <br />
            {a.style ?? "N/A"}
            <br />
            {a.accuracy}% · {a.median === null ? "N/A" : a.median + " ms"} ·
            consistency {a.consistency ?? "N/A"}
          </span>
          <b>{a.total} pts</b>
          <strong>Best {a.best}</strong>
        </article>
      ))}
    </details>
  );
}
