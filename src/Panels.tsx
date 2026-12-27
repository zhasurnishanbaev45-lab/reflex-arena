import { useState } from "react";
import {
  Play,
  Download,
  RotateCcw,
  Trophy,
  UserPlus,
  Ghost,
} from "lucide-react";
import {
  activeRuns,
  standings,
  playerKey,
  names,
  thresholds,
  tiers,
  type Result,
} from "./scoring";
import { type defaults, backup, today, competition } from "./storage";
import type { Rival } from "./rival";
import { parseHeat } from "./heats";
import { Podium } from "./Podium";
import { downloadCard, tip, breakdown } from "./card";
export const instructions = [
  "Tap each glowing ring. Avoid the red ×.",
  "Watch the tiles, then repeat the sequence.",
  "Select every shape matching the rule.",
];

export function Brief({ info }: { info: boolean }) {
  return (
    <>
      <h2>{info ? "How to play" : "Get ready"}</h2>
      {names.map((n, i) => {
        return (
          <article key={n}>
            <div className="preview" aria-hidden>
              {i === 0 ? (
                <>
                  <span>◎</span>
                  <span className="bad">×</span>
                </>
              ) : i === 1 ? (
                <>
                  {[2, 8, 4].map((n) => (
                    <i key={n}>{n}</i>
                  ))}
                </>
              ) : (
                <>
                  <span>△</span>
                  <span>○</span>
                  <span>△</span>
                </>
              )}
            </div>
            <div>
              <b>{n}</b>
              <div>{instructions[i]}</div>
            </div>
            <small>30s</small>
          </article>
        );
      })}
      <p>
        {info
          ? "Practice accepts mouse, touch and keys 1–9 in rounds 2 and 3. Ghost Rival replays recorded scores only. "
          : ""}
        Stay in this window during ranked runs.
      </p>
      {info && (
        <details>
          <summary>Scoring &amp; arena ranks</summary>
          <p>
            In-game times include display and input latency. Each round earns up
            to 1,000. Progress is hits out of 36, tiles in completed sequences
            out of 25, or matches out of 45, capped at 100%. Multiply progress
            by 550 + 250 × accuracy + 200 × speed. Speed is full for rounds 2–3.
            In round 1 each hit earns full speed credit at 250 ms or faster,
            falling linearly to zero at 900 ms. Average across hits.
          </p>
          <p>
            Accuracy is successes divided by successes, errors and misses.
            Memory counts finished attempts. Subtract 12 per error (35 for
            memory) and 3 per miss. Round and clamp to 0–1,000. Ties favor
            higher average accuracy, lower median reaction, then earlier finish.
          </p>
          <p>
            Internal ranks ·{" "}
            {tiers.map((t, i) => t + " " + thresholds[i] + "+").join(" · ")}
          </p>
        </details>
      )}
    </>
  );
}
export function Board({
  rows,
  spectator = false,
  competition: id,
  current,
}: {
  rows: Result[];
  spectator?: boolean;
  competition: string;
  current?: string;
}) {
  const [daily, setDaily] = useState(false);
  if (spectator) return <Podium rows={rows} competition={id} />;
  const day = rows.filter(
    (r) => new Date(r.time).toDateString() === new Date().toDateString(),
  );
  const list = standings(daily ? day : rows);
  const recent = [...rows].sort((a, b) => b.time - a.time).slice(0, 5);
  return (
    <>
      <h2>Leaderboard</h2>
      <div className="split">
        <div>
          <div className="row">
            <button aria-pressed={!daily} onClick={() => setDaily(false)}>
              Competition
            </button>
            <button aria-pressed={daily} onClick={() => setDaily(true)}>
              Today
            </button>
          </div>
          <h3>Top 10</h3>
          {!list.length && (
            <p>No scores yet. Finish a ranked run to claim first place.</p>
          )}
          {list.slice(0, 10).map((r, i) => (
            <article
              key={r.id}
              className={
                current && playerKey(current) === playerKey(r.name)
                  ? "selected"
                  : ""
              }
            >
              <strong>#{i + 1}</strong>
              <b>{r.name}</b>
              <strong>{r.total}</strong>
            </article>
          ))}
        </div>
        <div>
          <h3>
            <Trophy /> Daily champion
          </h3>
          <strong>
            {day[0]?.name ?? "Unclaimed"} {day[0]?.total}
          </strong>
          <h3>Recent results</h3>
          {recent.map((r) => (
            <article key={r.id}>
              <b>{r.name}</b>
              <strong>{r.total}</strong>
            </article>
          ))}
          <p>{rows.length} completed sessions</p>
          {!spectator && (
            <button onClick={() => backup(rows)}>Export JSON</button>
          )}
        </div>
      </div>
    </>
  );
}
export function Report({
  r,
  rival,
  rows,
  practice,
  go,
}: {
  r: Result;
  rival?: Rival;
  rows: Result[];
  practice: boolean;
  go: (s: string) => void;
}) {
  const player = playerKey(r.name);
  const pos = rows.some((x) => x.id === r.id)
    ? standings(rows).findIndex((x) => playerKey(x.name) === player) + 1
    : 0;
  const best = rows.find(
    (x) => x.id !== r.id && x.time <= r.time && playerKey(x.name) === player,
  );
  const margin = r.total - (rival?.timeline[89] ?? 0);
  const delta = r.total - (best?.total ?? 0);
  const rankLabel = practice
    ? "Practice"
    : pos
      ? "Player Rank #" + pos
      : "Unranked";
  const tier = tiers[thresholds.filter((t) => r.total >= t).length - 1];
  function polygon(points: number[]) {
    return points
      .map((p, i) => {
        const a = (i * Math.PI * 2) / 3;
        return [
          120 + Math.sin(a) * p * 0.095,
          115 - Math.cos(a) * p * 0.095,
        ].join(",");
      })
      .join(" ");
  }
  return (
    <>
      <div className="finishHead">
        <div>
          <small>
            {r.name} · {rankLabel}
          </small>
          <h2>{tier}</h2>
        </div>
        <div className="score">
          {r.total} <span>/ 3000</span>
        </div>
      </div>
      <p>
        {r.accuracy}% average accuracy{" "}
        {!practice && pos
          ? best
            ? " · " +
              (delta > 0
                ? "New personal best +" + delta
                : delta === 0
                  ? "Matched personal best"
                  : Math.abs(delta) + " below personal best") +
              " (previous " +
              best.total +
              ")"
            : " · First ranked finish"
          : ""}
      </p>
      {rival && (
        <div className="challenge">
          <Ghost />
          {margin === 0
            ? "Tied with " + rival.name
            : margin > 0
              ? "Beat " + rival.name + " by " + margin
              : Math.abs(margin) + " behind " + rival.name}
        </div>
      )}
      <div className="split report">
        <svg
          viewBox="0 0 240 205"
          aria-label="Round scores out of 1000"
          role="img"
        >
          {[250, 500, 750, 1000].map((n) => (
            <polygon
              key={n}
              points={polygon([n, n, n])}
              stroke="#486890"
              fill="none"
            />
          ))}
          <polygon
            points={polygon(r.points)}
            fill="#42dfff66"
            stroke="#43deff"
            strokeWidth="3"
          />
          {["Signal", "Pattern", "Decision"].map((n, i) => (
            <text
              key={n}
              x={[120, 199, 41][i]}
              y={i ? 186 : 14}
              textAnchor="middle"
              fill="white"
              fontSize="13"
            >
              {n}
            </text>
          ))}
        </svg>
        <div>
          {names.map((n, i) => (
            <article key={n}>
              <div>
                <b>{n}</b>
                <div>{breakdown(r)[i]}</div>
              </div>
              <strong>{r.points[i]}</strong>
            </article>
          ))}
        </div>
      </div>
      <p className="tip">
        <b>Next run</b> · {tip(r)}
      </p>
      <div className="row">
        <button className="primary" onClick={() => go("brief")}>
          <RotateCcw />
          Replay
        </button>
        <button onClick={() => go("name")}>
          <UserPlus />
          Next player
        </button>
        <button onClick={() => go("board")}>
          <Trophy />
          Leaderboard
        </button>
        <button onClick={() => void downloadCard(r, rankLabel, tier)}>
          <Download />
          Save PNG
        </button>
      </div>
    </>
  );
}
type Pref = typeof defaults;
export function Settings({
  p,
  set,
  admin,
  all,
  change,
  go,
  full,
}: {
  p: Pref;
  set: (p: Pref) => void;
  admin: boolean;
  all: Result[];
  change: (action: "delete" | "clear" | "add", r: Result[]) => Promise<void>;
  go: (s: string) => void;
  full: () => void;
}) {
  const [pin, enter] = useState(""),
    [open, unlock] = useState(!p.pin),
    [draft, edit] = useState(p);
  const [selected, select] = useState<Result[]>([]);
  const active = activeRuns(all, competition(p));
  const history = [
    ...new Set([
      ...p.catalog,
      ...all.map((r) => r.competition),
      competition(p),
    ]),
  ].filter((id) => parseHeat(id));
  if (admin && !open)
    return (
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (pin === p.pin) unlock(true);
          else alert("Incorrect PIN");
        }}
      >
        <h2>Operator PIN</h2>
        <input
          type="password"
          aria-label="PIN"
          value={pin}
          onChange={(e) => enter(e.target.value)}
        />
        <button>Unlock</button>
      </form>
    );
  return (
    <>
      <h2>{admin ? "Booth controls" : "Settings"}</h2>
      {admin && (
        <>
          <div className="heatStats">
            <small>
              {p.heat || "Open heat"} · S{p.rotation + 1}
            </small>
            <h3>
              <Trophy />
              {active.length
                ? active[0].name + " · " + active[0].total
                : "No champion yet"}
            </h3>
            <p>
              {active.length} ranked finishes ·{" "}
              {new Set(active.map((x) => x.name.toLowerCase())).size} aliases ·{" "}
              {active.length
                ? Math.round(
                    active.reduce((n, r) => n + r.total, 0) / active.length,
                  )
                : "—"}{" "}
              average
            </p>
            <p>Practice is excluded.</p>
          </div>
          <div className="row">
            <button onClick={() => go("name")}>
              <Play />
              New player
            </button>
            <button
              onClick={() => {
                localStorage.setItem("resetSession", crypto.randomUUID());
                go("home");
              }}
            >
              Reset session
            </button>
            <a href="/leaderboard" target="_blank" rel="noreferrer">
              Spectator display ↗
            </a>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.event.trim() || draft.heat.includes("·"))
                return alert("Enter a competition and omit · from heat names.");
              const saved = {
                ...draft,
                event: draft.event.trim(),
                heat: draft.heat.trim(),
              };
              set({
                ...saved,
                catalog: [...new Set([...history, competition(saved)])],
                contrast: p.contrast,
                reduced: p.reduced,
                mute: p.mute,
                volume: p.volume,
                music: p.music,
              });
              alert("Configuration saved");
            }}
          >
            <label>
              Load a heat
              <select
                value=""
                onChange={(e) => {
                  const h = parseHeat(e.target.value);
                  if (h) edit({ ...draft, ...h });
                }}
              >
                <option value="">Select saved configuration</option>
                {history.map((id) => (
                  <option key={id}>{id}</option>
                ))}
              </select>
            </label>
            <label>
              Competition name
              <input
                required
                maxLength={32}
                value={draft.event}
                onChange={(e) => edit({ ...draft, event: e.target.value })}
              />
            </label>
            <label>
              Heat name
              <input
                placeholder="Open heat"
                maxLength={24}
                value={draft.heat}
                onChange={(e) =>
                  edit({ ...draft, heat: e.target.value, rotation: 0 })
                }
              />
            </label>
            <div className="row">
              <span>Seed S{draft.rotation + 1}</span>
              <button
                type="button"
                onClick={() => edit({ ...draft, rotation: draft.rotation + 1 })}
              >
                Rotate seed
              </button>
            </div>
            <p>Save to activate this heat. Each seed has its own board.</p>
            <label>
              Seed date (blank for daily)
              <input
                type="date"
                value={draft.date}
                onChange={(e) => edit({ ...draft, date: e.target.value })}
              />
            </label>
            <label>
              Ranked controls
              <select
                value={draft.controls}
                onChange={(e) => edit({ ...draft, controls: e.target.value })}
              >
                <option>Mouse</option>
                <option>Touch</option>
                <option>Mouse + keys</option>
              </select>
            </label>
            <label>
              Allow practice
              <input
                type="checkbox"
                checked={draft.practice}
                onChange={(e) => edit({ ...draft, practice: e.target.checked })}
              />
            </label>
            <label>
              Countdown (seconds)
              <input
                type="number"
                required
                min="1"
                max="10"
                value={draft.countdown}
                onChange={(e) => edit({ ...draft, countdown: +e.target.value })}
              />
            </label>
            <label>
              Idle reset (seconds)
              <input
                type="number"
                required
                min="15"
                max="600"
                value={draft.timeout}
                onChange={(e) => edit({ ...draft, timeout: +e.target.value })}
              />
            </label>
            <label>
              Local PIN (optional)
              <input
                type="password"
                value={draft.pin}
                onChange={(e) => edit({ ...draft, pin: e.target.value })}
              />
            </label>
            <button>Save configuration</button>
          </form>
        </>
      )}
      <label>
        Effects volume · {p.volume}%
        <input
          type="range"
          aria-label="Effects volume"
          value={p.volume}
          onChange={(e) => set({ ...p, volume: +e.target.value })}
        />
      </label>
      <label>
        Menu music · {p.music}%
        <input
          type="range"
          aria-label="Music volume"
          value={p.music}
          onChange={(e) => set({ ...p, music: +e.target.value })}
        />
      </label>
      {(["mute", "contrast", "reduced"] as const).map((k, i) => (
        <label key={k}>
          {["Mute", "High contrast", "Reduce motion"][i]}
          <input
            type="checkbox"
            checked={p[k]}
            onChange={(e) => set({ ...p, [k]: e.target.checked })}
          />
        </label>
      ))}
      <button onClick={full}>Toggle fullscreen</button>
      {admin ? (
        <>
          <h3>Local storage · {all.length} ranked runs</h3>
          <p>
            {(JSON.stringify(all).length / 1024).toFixed(1)} KB of JSON ·{" "}
            {today()}
          </p>
          <button onClick={() => backup(all)}>Export all JSON</button>
          <label>
            Restore backup
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                try {
                  const data = JSON.parse(await f.text());
                  if (!Array.isArray(data)) throw Error();
                  await change("add", data);
                } catch {
                  alert("Invalid backup");
                }
              }}
            />
          </label>
          <details>
            <summary>Select scores for removal</summary>
            {all.map((r) => (
              <label key={r.id}>
                {r.name} · {r.total} · {r.competition} ·{" "}
                {new Date(r.time).toLocaleString()}
                <input
                  type="checkbox"
                  checked={selected.some((x) => x.id === r.id)}
                  onChange={(e) =>
                    select(
                      e.target.checked
                        ? [...selected, r]
                        : selected.filter((x) => x.id !== r.id),
                    )
                  }
                />
              </label>
            ))}
            <button
              disabled={!selected.length}
              onClick={() => {
                if (confirm("Delete selected scores?")) {
                  void change("delete", selected);
                  select([]);
                }
              }}
            >
              Delete selected
            </button>
          </details>
          <button
            className="danger"
            onClick={() => {
              if (
                confirm("Permanently clear ALL competitions on this browser?")
              )
                void change("clear", []);
            }}
          >
            Clear all competition data
          </button>
        </>
      ) : (
        <a href="/admin">Booth controls</a>
      )}
    </>
  );
}
