import { useEffect, useState } from "react";
import type { Engine } from "../game/engine";
import { sum, names } from "../scoring";
import { rivalScore, type Rival } from "../rival";
import { finalists, leaders, official, unresolved, type Cup } from "./model";
import { Podium } from "../Podium";
import type { Result } from "../scoring";
type Match = {
  id: string;
  name: string;
  stage: string;
  round: string;
  left: number;
  score: number;
  ghost?: number;
  rival?: string;
  streak: number;
  sequence: number;
};
type Feed =
  | { kind: "ask" }
  | { kind: "stop"; id: string }
  | { kind: "match"; match: Match };
function feed() {
  return typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("arena-live")
    : null;
}
export function transmit(
  e: Engine,
  run: { name: string; id: string; rival?: Rival; label: string },
) {
  const channel = feed();
  let sequence = 0,
    ended = false;
  const send = () => {
    if (ended) return;
    if (
      e.phase !== "play" &&
      e.phase !== "countdown" &&
      e.phase !== "transition"
    ) {
      channel?.postMessage({ kind: "stop", id: run.id });
      return;
    }
    const match: Match = {
      id: run.id,
      name: run.name,
      stage: run.label,
      round: (e.phase === "play" ? "" : "Ready · ") + names[e.round],
      left: e.left,
      streak: e.s.streak,
      score: sum(e.points),
      rival: run.rival?.name,
      ghost: run.rival ? rivalScore(run.rival, e.seconds) : undefined,
      sequence: ++sequence,
    };
    channel?.postMessage({ kind: "match", match });
  };
  if (channel)
    channel.onmessage = ({ data }) => {
      if (data.kind === "ask") send();
    };
  const timer = setInterval(send, 750);
  function stop() {
    if (ended) return;
    ended = true;
    clearInterval(timer);
    channel?.postMessage({ kind: "stop", id: run.id });
    channel?.close();
    window.removeEventListener("pagehide", stop);
  }
  window.addEventListener("pagehide", stop);
  return { send, stop };
}
export function useLive(cup?: Cup) {
  const [live, set] = useState<Match>();
  useEffect(() => {
    const channel = feed();
    if (!channel) return;
    let last: Match | undefined, expiry: number;
    const clear = () => {
      last = undefined;
      set(undefined);
      clearTimeout(expiry);
    };
    const request = () => {
      channel.postMessage({ kind: "ask" });
    };
    channel.onmessage = ({ data }: MessageEvent<Feed>) => {
      if (data.kind === "stop" && data.id === last?.id) clear();
      if (data.kind !== "match") return;
      const m = data.match;
      if (last?.id === m.id && last.sequence >= m.sequence) return;
      last = m;
      set(m);
      clearTimeout(expiry);
      expiry = window.setTimeout(clear, 2800);
    };
    request();
    const timer = setInterval(() => {
      if (!last) request();
    }, 2000);
    document.addEventListener("visibilitychange", request);
    return () => {
      clearTimeout(expiry);
      clearInterval(timer);
      channel.close();
      document.removeEventListener("visibilitychange", request);
    };
  }, []);
  return !cup || cup.seat?.id === live?.id ? live : undefined;
}
export function MatchView({ match: m }: { match: Match }) {
  const delta = m.score - (m.ghost ?? 0);
  return (
    <div className="onAir">
      <small>
        <i /> LIVE　/　{m.stage}
      </small>
      <h2>
        {m.round} <em>{m.left}s</em>
      </h2>
      <div className="duel">
        {[m.score, m.ghost].map(
          (score, i) =>
            score !== undefined && (
              <section key={i}>
                <b>{i ? m.rival : m.name}</b>
                <strong>{score}</strong>
                <progress max={3000} value={score} />
              </section>
            ),
        )}
      </div>
      <p>
        {m.streak} streak{" "}
        {m.ghost !== undefined &&
          "　/　" +
            (delta > 0
              ? "Leading +" + delta
              : delta < 0
                ? "Behind " + delta
                : "Tied")}
      </p>
    </div>
  );
}
export function Lineup({ cup: c }: { cup: Cup }) {
  return (
    <div className="lineup">
      {finalists(c).map((name, i) => {
        const status = c.people.find((p) => p.name === name)?.finalStatus;
        const dnf = c.dnfs.some(
          (d) => !d.restoration && d.stage === "Final" && d.name === name,
        );
        const row = c.final.find((r) => r.name === name);
        return (
          <article key={name}>
            <span>Q{i + 1}</span>
            <b>{name}</b>
            <strong>
              {status ||
                (row
                  ? "Played · Finished · " + row.total
                  : c.seat?.name === name
                    ? "Playing"
                    : dnf
                      ? "DNF"
                      : "Waiting")}
            </strong>
          </article>
        );
      })}
    </div>
  );
}
export function Championship({ cup: c }: { cup: Cup }) {
  const places = leaders(c, true).slice(0, 3);
  if (c.cancelled) return null;
  if (!official(c)) return <h2>Historical results · unresolved review</h2>;
  if (!places.length) return <h2>No winner · No eligible final scores</h2>;
  return (
    <div className="ceremony">
      <small>{c.name}　 /　 Championship results</small>
      <h2>Champion</h2>
      <div>
        {places.map((r, i) => (
          <section key={r.id}>
            <small>0{i + 1}</small>
            <b>{r.name}</b>
            <strong>{r.total}</strong>
          </section>
        ))}
      </div>
    </div>
  );
}
export function Broadcast({
  cup: c,
  rows,
  id,
}: {
  cup?: Cup;
  rows: Result[];
  id: string;
}) {
  const live = useLive(c);
  const [view, choose] = useState("Auto");
  const stage = c?.stage;
  const auto = live
    ? "Live"
    : stage === "Completed"
      ? "Champion"
      : stage === "Final" || stage === "Qualification closed"
        ? "Finalists"
        : stage === "Registration" || stage === "Draft"
          ? "Attract"
          : "Standings";
  const show = view === "Auto" ? auto : view;
  const views = [
    "Auto",
    "Attract",
    "Live",
    "Standings",
    ...(c
      ? [
          "Qualification",
          ...(finalists(c).length && stage !== "Qualification"
            ? ["Finalists"]
            : []),
          ...(stage === "Completed" ? ["Champion"] : []),
        ]
      : []),
  ];
  return (
    <>
      {c && unresolved(c, show === "Qualification" ? false : undefined) && (
        <strong>Provisional · pending review</strong>
      )}
      <select
        className="director"
        aria-label="Broadcast view"
        value={view}
        onChange={(e) => choose(e.target.value)}
      >
        {views.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      {show === "Live" && live ? (
        <MatchView match={live} />
      ) : show === "Attract" || show === "Live" ? (
        <div className="attract">
          <img src={import.meta.env.BASE_URL + "icons/logo.svg"} alt="" />
          <h2>{c?.name ?? "Reflex Arena"}</h2>
          <p>
            {stage ?? "90 seconds · Three challenges"}　/　
            {show === "Live" ? "Waiting for a match" : "Step up to play"}
          </p>
        </div>
      ) : c && show === "Champion" && stage === "Completed" ? (
        <Championship cup={c} />
      ) : c && show === "Finalists" ? (
        <>
          <h2>{c.name} · Finalists</h2>
          <Lineup cup={c} />
        </>
      ) : (
        <Podium
          rows={c && show === "Qualification" ? results(c, false) : rows}
          competition={id}
          eventTitle={
            c
              ? c.name +
                " · " +
                (show === "Qualification" ? "Qualification" : stage)
              : undefined
          }
        />
      )}
    </>
  );
}
import { results } from "./model";
