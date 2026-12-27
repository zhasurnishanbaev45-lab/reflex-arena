import { useState, useEffect } from "react";
import { download } from "./event/store";
const key = "reflex-study-v1";
const blank = () => ({
  started: 0,
  completed: 0,
  abandoned: 0,
  replays: 0,
  seconds: 0,
  errors: 0,
  enjoymentSum: 0,
  enjoymentCount: 0,
  claritySum: 0,
  clarityCount: 0,
});
type Totals = ReturnType<typeof blank>;
function read() {
  const v = JSON.parse(localStorage.getItem(key) ?? "{}");
  const out = blank();
  for (const k of Object.keys(out) as (keyof Totals)[])
    if (Number.isSafeInteger(v[k]) && v[k] >= 0) out[k] = v[k];
  return out;
}
function save(add: Partial<Totals>) {
  try {
    const t = read();
    for (const k of Object.keys(add) as (keyof Totals)[]) t[k] += add[k] ?? 0;
    localStorage.setItem(key, JSON.stringify(t));
    return true;
  } catch {
    return false;
  }
}
export function study(replay: boolean) {
  const start = performance.now();
  let done = false,
    rated = false;
  const error = () => save({ errors: 1 });
  const stop = (completed: boolean) => {
    if (done) return;
    done = true;
    window.removeEventListener("error", error);
    window.removeEventListener("unhandledrejection", error);
    window.removeEventListener("pagehide", abandon);
    save(
      completed
        ? {
            completed: 1,
            seconds: Math.round((performance.now() - start) / 1000),
          }
        : { abandoned: 1 },
    );
  };
  const abandon = () => stop(false);
  if (!save({ started: 1, replays: Number(replay) })) return;
  window.addEventListener("error", error);
  window.addEventListener("unhandledrejection", error);
  window.addEventListener("pagehide", abandon);
  return {
    stop,
    rate: (enjoyment: number, clarity: number) => {
      if (
        rated ||
        ![enjoyment, clarity].every(
          (n) => Number.isInteger(n) && n >= 0 && n <= 5,
        )
      )
        return false;
      rated = save({
        enjoymentSum: enjoyment,
        enjoymentCount: Number(!!enjoyment),
        claritySum: clarity,
        clarityCount: Number(!!clarity),
      });
      return rated;
    },
  };
}
export function Survey({
  session,
}: {
  session: NonNullable<ReturnType<typeof study>>;
}) {
  const [status, set] = useState("");
  return (
    <details className="share">
      <summary>Optional anonymous ratings</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          set(
            session.rate(
              Number(data.get("Enjoyment")),
              Number(data.get("Control clarity")),
            )
              ? "Saved locally"
              : "Already rated or storage unavailable",
          );
        }}
      >
        {["Enjoyment", "Control clarity"].map((k) => (
          <label key={k}>
            {k} · 1 low, 5 high
            <select name={k}>
              <option value="0">Skip</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        ))}
        <button>Submit ratings</button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}
export function StudyDesk() {
  const [data, set] = useState<Totals>();
  useEffect(() => {
    const refresh = () => {
      try {
        set(read());
      } catch {
        set(undefined);
      }
    };
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  return (
    <details>
      <summary>Anonymous practice totals</summary>
      {data ? (
        <>
          <p>
            Only practice runs with consent. No player identity or individual
            log.
          </p>
          <p>
            {data.started} starts · {data.completed} completed ·{" "}
            {data.abandoned} abandoned · {data.replays} replays · {data.errors}{" "}
            technical errors
          </p>
          <button
            onClick={() =>
              download(
                "playtest.json",
                JSON.stringify({ schema: 1, ...data }, null, 2),
              )
            }
          >
            Export anonymous totals
          </button>
          <button
            onClick={() => {
              if (confirm("Clear all anonymous playtest totals?")) {
                localStorage.removeItem(key);
                set(blank());
              }
            }}
          >
            Clear anonymous totals
          </button>
        </>
      ) : (
        <p>Storage unavailable</p>
      )}
    </details>
  );
}
