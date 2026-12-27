import { combo, publish, type Activity } from "./preview";
import { reserve, release } from "../station";
import { Progress } from "./Progress";
import { useEffect, useRef, useState } from "react";
import { duration, replay, rounds, type Tap } from "./combat";
import { wavesFor, type Finish, type Seat, type Battle } from "./model";
import { apply, save, staged, useBattles } from "./store";
import { Core, Health, Board, card } from "./Display";
import { sound } from "../sound";
import { download } from "../event/store";
import { playerKey } from "../scoring";
function Combat({
  seat,
  finish,
  battle,
  mute,
  toggle,
}: {
  battle: string;
  mute: boolean;
  toggle: () => void;
  seat: Seat;
  finish: (a: Finish) => void;
}) {
  const [waves] = useState(() => wavesFor(seat));
  const [start] = useState(() => performance.now());
  const [time, tick] = useState(0);
  const trace = useRef<Tap[]>([]);
  const telemetry = useRef<Activity>({
    elapsed: 0,
    hits: 0,
    combo: 0,
    damage: 0,
    impact: "idle",
    pulse: 0,
  });
  const lastTap = useRef(-1000);
  const [stats, set] = useState(() => replay(waves, []));
  const round = Math.min(2, Math.floor(time / 17000));
  useEffect(() => {
    sound.play(round ? "round" : seat.phase === 3 ? "start" : "countdown");
  }, [round]);
  useEffect(() => {
    let errors = 0;
    let latest = waves.map(() => 0);
    const stop = publish(battle, seat.id, () => {
      const elapsed = Math.floor(performance.now() - start);
      return {
        ...telemetry.current,
        elapsed,
        combo: combo(waves, latest, elapsed),
        impact:
          elapsed - lastTap.current < 420 ? telemetry.current.impact : "idle",
      };
    });
    function press(node: number, kind: Tap[2]) {
      const t = Math.floor(performance.now() - start);
      if (t >= duration || trace.current.length >= 512) return;
      const taps = trace.current;
      taps.push([t, node, kind]);
      const result = replay(waves, taps);
      latest = result.steps;
      const chain = combo(waves, latest, t);
      const missed = result.errors > errors;
      const milestone =
        !missed &&
        chain > 0 &&
        chain % 5 === 0 &&
        result.objectives > telemetry.current.hits;
      sound.play(missed ? "miss" : milestone ? "streak" : "hit");
      telemetry.current = {
        elapsed: t,
        hits: result.objectives,
        damage: result.damage,
        combo: chain,
        pulse: taps.length,
        impact: missed ? "miss" : "hit",
      };
      lastTap.current = t;
      errors = result.errors;
      tick(t);
      set(result);
    }
    function key(e: KeyboardEvent) {
      if (
        !e.repeat &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        /^[1-6]$/.test(e.key)
      )
        press(+e.key - 1, "key");
    }
    function click(e: MouseEvent) {
      if (!(e.target instanceof Element)) return;
      const node = e.target.closest<HTMLElement>("[data-node]");
      if (!node || e.button !== 0) return;
      press(
        Number(node.dataset.node),
        e.detail === 0
          ? "key"
          : (e as PointerEvent).pointerType === "touch"
            ? "touch"
            : "mouse",
      );
    }
    window.addEventListener("keydown", key);
    window.addEventListener("click", click);
    const timer = setInterval(() => {
      const t = Math.floor(performance.now() - start);
      if (t >= duration) {
        clearInterval(timer);
        finish({
          type: "finish",
          id: seat.id,
          trace: trace.current,
          at: Math.max(Date.now(), seat.started + duration),
        });
      } else tick(t);
    }, 40);
    return () => {
      clearInterval(timer);
      stop();
      window.removeEventListener("keydown", key);
      window.removeEventListener("click", click);
      sound.stopEffects();
    };
  }, [seat, start, waves]);
  const i = waves.findIndex((w) => w.start <= time && time < w.end),
    w = waves[i],
    step = stats.steps[i];
  const chain = combo(waves, stats.steps, time);
  const impact =
    time - lastTap.current < 360 ? telemetry.current.impact : "idle";
  const intro = time % 17000 < 2000;
  const watch = w && time < w.ready;
  const lit =
    w &&
    (round === 0 && !watch
      ? w.order[0]
      : round === 1 && watch
        ? w.order[Math.floor((time - w.start) / 500)]
        : -1);
  const hint = intro
    ? [
        "Tap the lit ◆ once",
        "Watch, then repeat in order",
        "Match the symbol · avoid ×",
      ][round]
    : !w
      ? "Stand by"
      : step < 0
        ? "Miss · wait for next"
        : step === w.order.length
          ? "✓ Locked"
          : round === 1
            ? watch
              ? "Watch · " +
                (1 + Math.floor((time - w.start) / 500)) +
                " / " +
                w.order.length
              : "Repeat · " + step + " / " + w.order.length
            : round === 0
              ? watch
                ? "Wait…"
                : "Hit ◆"
              : "Match " + w.goal;
  return (
    <main className={"combat phase" + seat.phase + " " + impact}>
      <section>
        <small>
          {seat.rules === "Core-1" ? "P" + seat.phase + " · " : ""}
          {seat.name}　 /　 {Math.ceil((duration - time) / 1000)}s
        </small>
        <h2>{rounds[round]}</h2>
        <button
          className="quickMute"
          aria-label={mute ? "Unmute" : "Mute"}
          onClick={toggle}
        >
          {mute ? "Unmute" : "Mute"}
        </button>
        <strong aria-live="polite">
          {hint}
          {intro && " · " + Math.ceil((2000 - (time % 17000)) / 1000)}
        </strong>
        <progress
          aria-label="Round time remaining"
          max={17000}
          value={17000 - (time % 17000)}
        />
        <p>
          {stats.score} pts · {stats.objectives}/23 locks · ×{chain} combo
        </p>
      </section>
      <div className="orbitGrid">
        <Core phase={seat.phase} />
        <div className="impactLabel" aria-hidden="true">
          {impact === "hit" ? "✓" : impact === "miss" ? "×" : ""}
        </div>
        {Array.from({ length: 6 }, (_, j) => {
          const active = w && step >= 0 && step < w.order.length;
          const on = active && lit === j;
          return (
            <button key={j} data-node={j} className={on ? "lit" : ""}>
              <span>{j + 1}</span>
              {on ? "◆" : active && round === 2 ? w.faces[j] : "·"}
            </button>
          );
        })}
      </div>
    </main>
  );
}
export function Player({
  soloMode,
  home,
  mute,
  toggle,
}: {
  soloMode: boolean;
  home: () => void;
  mute: boolean;
  toggle: () => void;
}) {
  const { all, battle, solo, error } = useBattles();
  const [seat, play] = useState<Seat>(),
    [finished, record] = useState<Finish>(),
    [eventId, select] = useState("");
  const [message, warn] = useState(""),
    [busy, lock] = useState(false);
  const [saved, done] = useState<Battle>();
  const stored = all.find((x) => x.id === eventId);
  const b =
    seat || finished
      ? saved && (!stored || saved.journal.length > stored.journal.length)
        ? saved
        : stored
      : soloMode
        ? solo
        : battle;
  const row =
    b?.rows.find((r) => r.id === finished?.id) ??
    saved?.rows.find((r) => r.id === finished?.id);
  const active = useRef("");
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
      release(active.current);
    },
    [],
  );
  useEffect(() => {
    if (seat && b && b.seat?.id !== seat.id) release(seat.id);
  }, [seat, b]);
  async function enter(name: string) {
    if (!b || busy) return;
    lock(true);
    warn("");
    const id = crypto.randomUUID();
    try {
      await reserve(id);
      if (!mounted.current) {
        release(id);
        return;
      }
      const x = await apply(b.id, {
        type: "join",
        id,
        name: name.trim(),
        at: Date.now(),
      });
      if (!mounted.current) {
        release(id);
        return;
      }
      active.current = id;
      select(x.id);
      done(x);
      play(x.seat);
    } catch (e) {
      release(id);
      warn(String(e));
    } finally {
      lock(false);
    }
  }
  async function commit(a: Finish, id: string) {
    active.current = "";
    record(a);
    play(undefined);
    select(id);
    lock(true);
    warn("");
    try {
      const x = await save(id, a);
      done(x);
      const r = x.rows.find((r) => r.id === a.id);
      if (x.finisher === a.id) sound.play("victory");
      else if (r?.accepted)
        sound.play(
          r.phase !== x.phase ? (x.phase === 3 ? "start" : "round") : "streak",
        );
    } catch (e) {
      warn(
        "Save failed · " +
          String(e) +
          ". Keep this tab open or export evidence.",
      );
    } finally {
      release(a.id);
      lock(false);
    }
  }
  if (seat && (!b || b.seat?.id === seat.id))
    return (
      <Combat
        battle={eventId}
        mute={mute}
        toggle={toggle}
        seat={seat}
        finish={(a) => commit(a, eventId)}
      />
    );
  const pending = b?.seat && staged(b.seat.id);
  const won = b?.finisher;
  const current =
    b && row
      ? b.rows.filter(
          (r) =>
            r.phase === row.phase &&
            ["Valid", "Approved"].includes(r.status) &&
            playerKey(r.name) === playerKey(row.name),
        )
      : [];
  return (
    <main className={"corePage" + (won && row ? " won" : "")}>
      <div className="hud">
        <button
          disabled={busy}
          onClick={() => {
            if (
              !finished ||
              row ||
              confirm(
                "Leave before saving? Export evidence first if storage is full.",
              )
            )
              home();
          }}
        >
          ← Home
        </button>
        <button onClick={toggle}>{mute ? "Unmute" : "Mute"}</button>
      </div>
      {(message || error) && <p role="alert">{message || error}</p>}
      <div className="coreSplit">
        <section>
          <small>
            {soloMode ? "EXPRESS　 /　 SOLO" : (b?.name ?? "Community Battle")}
          </small>
          <h2>
            {soloMode ? "Express" : won ? "CORE DEFEATED" : "TEMPEST CORE"}
          </h2>
          <Core phase={b?.phase} />
          {b && !soloMode && <Health b={b} />}
        </section>
        <section>
          {seat ? (
            <p>
              Station released. <button onClick={home}>Return home</button>
            </p>
          ) : row && b ? (
            <>
              <small>
                {row.status} · {row.role}
              </small>
              <h2>{row.name}</h2>
              <h2>
                <em>{row.score} pts</em>
              </h2>
              {!soloMode && (
                <h3>
                  +{row.accepted} damage{" "}
                  {row.status === "Pending" &&
                    " · " + row.damage + " under review"}
                </h3>
              )}
              <p>
                {row.objectives}/23 locks · {row.accuracy}% precision
                <br />
                {row.hits.join(" / ")} · Shields / Patterns / Surge
              </p>
              {current.length > 0 && (
                <p>
                  Personal best · {Math.max(...current.map((r) => r.score))} pts
                  this phase
                </p>
              )}
              {!soloMode && row.accepted > 0 && (
                <p className="impactSummary">
                  Your strike took {row.accepted} HP. Together the crowd has
                  dealt {b.max - b.hp} damage.
                  {b.phase > row.phase && " Next phase unlocked."}
                </p>
              )}
              {won === row.id && (
                <strong>Finishing strike · Together we won!</strong>
              )}
              <button
                className="primary"
                onClick={() => {
                  record(undefined);
                  done(undefined);
                  warn("");
                }}
              >
                Next player
              </button>
              {!soloMode && (
                <button onClick={() => card(b, row)}>Community PNG</button>
              )}
              {won && <Board b={b} limit={3} />}
              <Progress name={row.name} />
            </>
          ) : finished ? (
            <>
              {busy ? (
                "Saving…"
              ) : (
                <>
                  <button onClick={() => commit(finished, eventId)}>
                    Retry finish
                  </button>
                  <button
                    onClick={() =>
                      download("evidence.json", JSON.stringify(finished))
                    }
                  >
                    Export evidence
                  </button>
                </>
              )}
            </>
          ) : b?.seat ? (
            <>
              <p>Station reserved · {b.seat.name}</p>
              {pending ? (
                <button onClick={() => commit(pending, b.id)}>
                  Recover finish
                </button>
              ) : (
                <p>After an interruption ask staff to release this seat.</p>
              )}
            </>
          ) : b?.state === "Active" ? (
            <>
              <small>51 seconds　 /　 Tap or keys 1–6</small>
              <h2>{soloMode ? "Beat your best" : "Join the battle"}</h2>
              <p>
                Hit ◆, repeat a pattern, then match symbols.{" "}
                {soloMode
                  ? "Earn points for clean hits."
                  : "Land two clean locks to help the crowd drain the core."}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void enter(
                    String(new FormData(e.currentTarget).get("alias")),
                  );
                }}
              >
                <input
                  required
                  autoComplete="off"
                  name="alias"
                  aria-label="Battle nickname"
                  placeholder="Public nickname"
                  maxLength={16}
                />
                <button className="primary" disabled={busy}>
                  {soloMode ? "Start Express" : "Attack core"}
                </button>
              </form>
            </>
          ) : won && b ? (
            <>
              <h3>
                Victory · {b.rows.find((r) => r.id === won)?.name} landed the
                final strike
              </h3>
              <Board b={b} limit={Infinity} />
              <details>
                <summary>Save a participant card</summary>
                {b.rows
                  .filter((r) => r.accepted)
                  .map((r) => (
                    <button key={r.id} onClick={() => card(b, r)}>
                      {r.name} · +{r.accepted} PNG
                    </button>
                  ))}
              </details>
            </>
          ) : (
            <>
              <h3>{b?.state ?? "No active battle"}</h3>
              <a href={import.meta.env.BASE_URL + "admin/"}>Booth controls</a>
            </>
          )}
          {soloMode && b && (
            <details>
              <summary>Express standings · Any input</summary>
              {b.rows
                .filter((r) => ["Valid", "Approved"].includes(r.status))
                .sort((a, b) => b.score - a.score || a.at - b.at)
                .slice(0, 10)
                .map((r) => (
                  <p key={r.id}>
                    {r.name} · {r.score}
                  </p>
                ))}
            </details>
          )}
        </section>
      </div>
    </main>
  );
}
