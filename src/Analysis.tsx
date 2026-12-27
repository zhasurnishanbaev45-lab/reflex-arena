import { accuracy, median, names, sum, type Result } from "./scoring";
import { deviation, percentile, review, status } from "./scoring/v3";
import { metrics } from "./profile";
import { levels } from "./game/training";
import { trainingHistory } from "./trainingHistory";
const ms = (x: number | null) => (x === null ? "N/A" : Math.round(x) + " ms");
export function Analysis({
  r,
  mode,
  controls,
}: {
  r: Result;
  mode: string;
  controls: string;
}) {
  const times = r.stats[0].times;
  const early = sum(r.stats.map((s) => s.early ?? 0));
  const errors = sum(r.stats.map((s) => s.errors));
  const hits = sum(r.stats.map((s) => s.hits));
  const discipline =
    r.version !== "v3" || (!hits && !errors && !early)
      ? null
      : Math.round((100 * hits) / (hits + errors + early));
  const { values } = metrics(r);
  const axes = [values[0], values[1], values[4], discipline];
  const labels = [
    "Reaction speed",
    "Accuracy",
    "Consistency",
    "Input discipline",
  ];
  const tips = [
    "Start each ring from the middle.",
    "Check the shape before pressing.",
    "Use a steady pace across the ring waves.",
    "Wait for Repeat or Select before acting.",
  ];
  const ranked = axes
    .flatMap((v, i) => (v === null ? [] : [{ v, i }]))
    .sort((a, b) => b.v - a.v);
  const split = Math.floor(times.length / 2);
  const first = median(times.slice(0, split)),
    last = median(times.slice(times.length - split));
  return (
    <details className="share analysis">
      <summary>
        Skill Profile · {r.version.toUpperCase()} · {status(r)}
      </summary>
      <p>
        {mode} · {controls} · {r.training ? "Adaptive" : "Fixed difficulty"} ·{" "}
        {r.total} / 3000
      </p>
      {review(r.stats).map((reason) => (
        <p key={reason}>Review · {reason}. Prize results require review.</p>
      ))}
      <p>
        {hits} successes · {r.stats[0].miss + r.stats[2].miss} missed · {errors}{" "}
        errors · {r.version === "v3" ? early : "N/A"} false starts
      </p>
      {axes.map((v, i) => (
        <div className="measure" key={i}>
          <span>{labels[i]}</span>
          {v !== null ? (
            <meter aria-label={labels[i]} min="0" max="100" value={v} />
          ) : (
            <span />
          )}
          <b>{v ?? "N/A"}</b>
        </div>
      ))}
      {hits > 0 && ranked.length > 1 ? (
        <p>
          Strongest · {labels[ranked[0].i]}. Next · {tips[ranked.at(-1)!.i]}
        </p>
      ) : (
        <p>Complete more actions to compare strengths.</p>
      )}
      <h3>Ring timing</h3>
      <p>
        Median {ms(r.median)} · mean distance from median {ms(deviation(times))}
      </p>
      <p>
        10th percentile {ms(percentile(times, 0.1))} · 90th{" "}
        {ms(percentile(times, 0.9))}
      </p>
      {first !== null && last !== null && (
        <p>
          First {split} hits {ms(first)} → last {split} hits {ms(last)} ·{" "}
          {last === first
            ? "steady"
            : ms(Math.abs(last - first)) +
              (last < first ? " faster" : " slower")}
        </p>
      )}
      {!!times.length && (
        <div
          className="timings"
          role="img"
          aria-label={
            "Successful ring times in milliseconds: " +
            times.map(Math.round).join(", ")
          }
        >
          {times.map((v, i) => (
            <i key={i} style={{ height: Math.max(2, (100 * v) / 930) + "%" }} />
          ))}
        </div>
      )}
      {r.stats.map((s, i) => (
        <p key={i}>
          {names[i]} · {Math.round(accuracy(s) * 100)}% · {s.hits} correct ·{" "}
          {s.miss} missed · {s.errors} errors
        </p>
      ))}
      {r.training && (
        <>
          <h3>Local training · last five</h3>
          {trainingHistory(r.name)
            .slice(-5)
            .map((x) => (
              <p key={x.id}>
                {x.levels.map((l) => levels[l]).join(" → ")} · {x.score}
              </p>
            ))}
        </>
      )}
    </details>
  );
}
