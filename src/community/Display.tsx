import { usePreview } from "./preview";
import { memo, useMemo, useEffect, useState } from "react";
import { phases, rounds, duration } from "./combat";
import { leaders, type Battle, type Row } from "./model";
import { useBattles } from "./store";
export const Core = memo(function Core({ phase = 1 }: { phase?: number }) {
  return (
    <svg
      viewBox="-160 -160 320 320"
      className={"reactor phase" + phase}
      aria-hidden="true"
    >
      <circle
        r="144"
        fill="none"
        stroke="currentColor"
        strokeDasharray="1 5"
        strokeWidth="5"
        opacity=".5"
      />
      <g className="orbit">
        <circle
          r="131"
          fill="none"
          stroke="currentColor"
          strokeDasharray="85 52"
          strokeWidth="2"
        />
        {[0, 120, 240].map((a) => (
          <path
            key={a}
            transform={"rotate(" + a + ")"}
            d="M-12 -130L0 -142L12 -130L0 -118Z"
            fill="currentColor"
          />
        ))}
      </g>
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i} transform={"rotate(" + i * 60 + ")"}>
          <path
            d={
              phase === 1
                ? "M-54 -96L0 -114L54 -96L36 -68L0 -79L-36 -68Z"
                : phase === 2
                  ? "M-54 -96L0 -114L-12 -89L14 -96L0 -79L-36 -68Z M22 -109L54 -96L36 -68L15 -78L30 -92L12 -86Z"
                  : "M-54 -100L-10 -121L-37 -87Z M18 -99L54 -105L40 -80Z"
            }
            stroke="currentColor"
            fill="currentColor"
            fillOpacity=".16"
            strokeWidth="2"
          />
          <path
            d="M-29 -54L0 -68L29 -54L0 -45Z"
            fill="currentColor"
            opacity={i % 2 ? 0.45 : 0.85}
          />
          <path
            d="M-20 -35L20 -35L0 0Z"
            fill={i % 2 ? "currentColor" : "white"}
          />
        </g>
      ))}
      <g className="nucleus">
        <circle r="44" fill="#07132a" stroke="currentColor" strokeWidth="2" />
        <path d="M0 -38L32 -17V17L0 38L-32 17V-17Z" fill="currentColor" />
        <path d="M0 -38L32 -17L0 -7L-32 -17Z" fill="white" />
        <path d="M0 -7L32 -17V17L0 38Z" fill="#072154" opacity=".6" />
        <path d="M-14 -3L4 -24L1 -9H16L-6 22L-2 1Z" fill="white" />
      </g>
      <g className="shellOrbit" fill="none" stroke="currentColor">
        <circle r="119" strokeDasharray="35 12 6 9" strokeWidth="2" />
        <circle r="151" strokeDasharray="110 127" strokeWidth="1" />
        <circle r="73" strokeDasharray="4 6" strokeWidth="3" />
      </g>
      <circle
        className="shock"
        r="90"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
    </svg>
  );
});
export function Health({ b }: { b: Battle }) {
  return (
    <div className={"coreHealth phase" + b.phase}>
      <div>
        <b>
          {["I", "II", "III"][b.phase - 1]} · {phases[b.phase - 1]}
        </b>
        <b>
          {b.hp.toLocaleString("en-US")} / {b.max.toLocaleString("en-US")} HP
        </b>
      </div>
      <div
        className="hp"
        role="progressbar"
        aria-label="Boss health"
        aria-valuenow={b.hp}
        aria-valuemin={0}
        aria-valuemax={b.max}
      >
        <i style={{ width: (100 * b.hp) / b.max + "%" }} />
      </div>
    </div>
  );
}
export function Board({ b, limit = 5 }: { b: Battle; limit?: number }) {
  const list = useMemo(() => leaders(b), [b]);
  return (
    <div className="coreBoard">
      <small>Top contributors</small>
      {list.slice(0, limit).map((r, i) => (
        <div key={r.name}>
          <span>
            {i + 1}　{r.name}
          </span>
          <strong>{r.damage.toLocaleString("en-US")}</strong>
        </div>
      ))}
      {!list.length && <p>Land the first strike</p>}
    </div>
  );
}
function useWake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined,
      alive = true;
    async function request() {
      if (document.hidden || !navigator.wakeLock) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (!alive) await l.release();
        else lock = l;
      } catch {
        /* system display settings remain available */
      }
    }
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      alive = false;
      void lock?.release();
      document.removeEventListener("visibilitychange", request);
    };
  }, []);
}
const contributorLabel = (n: number) =>
  n === 1 ? "1 contributor" : n + " contributors";
export function Tv() {
  const { battle: b, error, all } = useBattles();
  const preview = usePreview(b);
  const [intro, announce] = useState("");
  const lastEvent = useMemo(
    () =>
      all
        .filter((x) => x.state === "Archived")
        .sort((a, b) => (b.ended ?? 0) - (a.ended ?? 0))[0],
    [all],
  );
  useWake();
  const [previous, set] = useState<Battle>();
  const [celebrate, flash] = useState(false);
  useEffect(() => {
    if (b?.finisher && previous?.id === b.id && !previous.finisher) flash(true);
    if (
      previous?.id === b?.id &&
      b &&
      previous &&
      previous.phase !== b.phase &&
      !b.finisher
    )
      announce(phases[b.phase - 1]);
    if (previous?.id !== b?.id) {
      announce("");
      flash(false);
    }
    set(b);
  }, [b]);
  useEffect(() => {
    if (!intro) return;
    const timer = setTimeout(() => announce(""), 3200);
    return () => clearTimeout(timer);
  }, [intro]);
  const recent = useMemo(() => {
    if (!b) return [];
    const credited = new Map(
      b.rows.filter((r) => r.accepted).map((r) => [r.id, r]),
    );
    const rows: Row[] = [];
    for (let i = b.journal.length - 1; i >= 0 && rows.length < 2; i--) {
      const a = b.journal[i];
      if (a.type !== "approve" && a.type !== "finish") continue;
      const row = credited.get(a.id);
      if (row) {
        rows.push(row);
        credited.delete(a.id);
      }
    }
    return rows;
  }, [b]);
  const latest = recent[0];
  const count = useMemo(() => (b ? leaders(b).length : 0), [b]);
  if (!b)
    return (
      <main className="coreTv">
        <Core />
        <h2>TEMPEST CORE</h2>
        <p>
          {error ||
            (lastEvent
              ? lastEvent.name +
                " · Event closed · " +
                (lastEvent.max - lastEvent.hp) +
                " confirmed damage"
              : "Community Battle · Step up for the next event")}
        </p>
      </main>
    );
  const lastAction = b.journal.at(-1);
  const result = b.rows.at(-1);
  const status = b.finisher
    ? "Finishing strike"
    : b.seat
      ? preview
        ? rounds[Math.floor(preview.elapsed / 17000)]
        : "Station reserved"
      : b.state !== "Active"
        ? b.state
        : lastAction?.type === "recover"
          ? "Turn interrupted"
          : lastAction?.type === "reject"
            ? "Review closed · no credit"
            : lastAction?.type === "reverse"
              ? "Credit corrected"
              : result?.status === "Pending"
                ? "Awaiting review"
                : "Next player";
  return (
    <main
      className={
        "coreTv phase" +
        b.phase +
        (celebrate ? " won" : "") +
        " " +
        (preview?.impact ?? "idle")
      }
      onAnimationEnd={(e) => {
        if (e.animationName === "nova") flash(false);
      }}
    >
      <small>
        REFLEX ARENA　 /　 {b.name}　 /　 {b.state}
      </small>
      <h2>{b.finisher ? "CORE DEFEATED" : "TEMPEST CORE"}</h2>
      <Health b={b} />
      <div className="tvGrid">
        <section className="announcer">
          <small>{status}</small>
          <h2>
            {b.finisher
              ? latest?.name
              : (b.seat?.name ??
                (result?.status === "Pending" ? result.name : "Join in"))}
          </h2>
          {preview ? (
            <div className="feed">
              <strong>
                {Math.ceil((duration - preview.elapsed) / 1000)}s left
              </strong>
              <p>
                {preview.hits} locks · ×{preview.combo} combo
              </p>
              <b>Preview · {preview.damage} HP</b>
              <small>Unconfirmed</small>
            </div>
          ) : (
            <p>
              {b.finisher
                ? "Final strike +" + latest?.accepted
                : b.seat
                  ? "Waiting for live signal"
                  : b.state === "Paused"
                    ? "Play paused"
                    : result?.status === "Pending"
                      ? "No damage until verified"
                      : "51 seconds per turn"}
            </p>
          )}
        </section>
        <div className="stageCore">
          <Core phase={b.phase} />
          {intro && !b.finisher && (
            <strong className="phaseIntro">{intro}</strong>
          )}
          {preview && (
            <span className="impactLabel">
              {preview.impact === "hit"
                ? "✓"
                : preview.impact === "miss"
                  ? "×"
                  : ""}
            </span>
          )}
        </div>
        <Board b={b} />
      </div>
      {b.hp > 0 && b.phase < 3 && (
        <small>
          {b.hp - Math.floor((b.max * (b.phase === 1 ? 7 : 3)) / 10)} HP to{" "}
          {phases[b.phase]}
        </small>
      )}
      <div className="ticker">
        <span>
          {contributorLabel(count)} · {(b.max - b.hp).toLocaleString("en-US")}{" "}
          confirmed damage
        </span>
        <span>
          {latest
            ? "Latest · " +
              recent.map((r) => r.name + " +" + r.accepted).join("   /   ")
            : "First strike open"}
        </span>
      </div>
    </main>
  );
}
export function card(b: Battle, r: Row) {
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 750;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(1020, 300, 0, 950, 360, 900);
  grad.addColorStop(0, "#0f5378");
  grad.addColorStop(1, "#050c1d");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 750);
  g.save();
  g.translate(970, 370);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    g.fillStyle = i % 2 ? "#54eaff" : "white";
    g.beginPath();
    g.moveTo(0, -35);
    g.lineTo(36, -156);
    g.lineTo(0, -196);
    g.fill();
    g.strokeStyle = "#50daff";
    g.strokeRect(-146, -146, 292, 292);
  }
  g.restore();
  const lines = [
    "REFLEX ARENA　 /　 COMMUNITY SHOWDOWN",
    b.name,
    b.finisher ? "TEMPEST CORE DEFEATED" : "TEMPEST CORE",
    r.name + " · " + r.role,
    "+" + r.accepted + " DAMAGE",
    contributorLabel(leaders(b).length) +
      "  /  " +
      (b.max - b.hp) +
      " shared damage",
    new Date(b.ended ?? r.at).toISOString().slice(0, 10) + "  ·  " + b.rules,
  ];
  lines.forEach((s, i) => {
    g.fillStyle = i % 2 ? "#fff" : "#50daff";
    g.font =
      "900 " + [24, 44, 44, 54, 74, 28, 24][i] + "px Orbitron, sans-serif";
    g.fillText(s, 60, 88 + i * 95, 680);
  });
  const link = document.createElement("a");
  link.download = "showdown.png";
  link.href = c.toDataURL();
  link.click();
}
