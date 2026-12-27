import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Trophy,
  Settings as Gear,
  Maximize,
  Volume2,
  VolumeX,
  Play,
  CircleHelp,
  ArrowLeft,
  Wifi,
  Pause,
  ChevronRight,
  Radio,
} from "lucide-react";
import "@fontsource-variable/space-grotesk";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import { Engine } from "./game/engine";
import { sound, victory } from "./sound";
import { mount } from "./game/arena";
import {
  type Result,
  names,
  nickname,
  median,
  overall,
  sum,
  version,
  activeRuns,
} from "./scoring";
import { competition, preferences, records, watch } from "./storage";
import { Board, Report, Settings, Brief, instructions } from "./Panels";
import { Race, Cue, Effects } from "./Race";
import { bestRival, type Rival } from "./rival";
import { Ghost } from "lucide-react";
import "./upgrade.css";
import Landscape from "./Landscape";

const spectator = location.pathname === "/leaderboard";
const admin = location.pathname === "/admin";
type Run = {
  id: string;
  name: string;
  competition: string;
  seed: string;
  practice: boolean;
  countdown: number;
  controls: string;
  rival?: Rival;
};
function Game({
  run,
  end,
  exit,
}: {
  run: Run;
  end: (r: Result) => void;
  exit: (s: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [e] = useState(
    () => new Engine(run.seed, performance.now(), run.countdown),
  );
  const [, render] = useState(0);
  const refresh = () => render((i) => i + 1);
  useEffect(() => {
    let done = false;
    return mount(
      ref.current!,
      e,
      run.practice,
      run.controls,
      () => {
        if (e.phase === "results" && !done) {
          done = true;
          end({
            id: run.id,
            name: run.name,
            seed: run.seed,
            competition: run.competition,
            practice: run.practice,
            timeline: run.practice ? undefined : e.timeline,
            stats: e.stats,
            points: e.points,
            total: sum(e.points),
            accuracy: overall(e.stats),
            median: median(e.stats[0].times),
            version,
            time: Date.now(),
            complete: true,
          });
        } else refresh();
      },
      () => exit("interrupted"),
    );
  }, [run, e]);
  const playing = e.phase === "play";
  return (
    <main className="playLayout">
      <section className="game">
        <div className="hud">
          <small>
            {run.practice ? "Practice" : run.controls} · {e.round + 1}/3
          </small>
          <span className="playName">
            {run.practice ? "Unranked" : "Ranked"}
          </span>
          {run.practice && playing && (
            <button
              aria-label="Pause"
              onClick={() => {
                e.pause(performance.now());
                refresh();
              }}
            >
              <Pause />
            </button>
          )}
          <button onClick={() => exit("home")}>Quit</button>
        </div>
        <h2>{names[e.round]}</h2>
        <div className="hud">
          <b
            className={
              playing && e.round === 1 && e.elapsed >= e.ready ? "repeat" : ""
            }
            aria-live="polite"
          >
            {playing ? e.hint : instructions[e.round]}
          </b>
          <strong>{playing ? e.left + "s" : ""}</strong>
        </div>
        <progress max="30" value={playing ? e.left : 30} />
        <div className="field">
          <div
            className="canvas"
            ref={ref}
            role="img"
            aria-label={instructions[e.round]}
          />
          {!playing && (
            <div className="overlay">
              {e.phase === "pause" ? (
                <button
                  onClick={() => {
                    e.resume(performance.now());
                    refresh();
                  }}
                >
                  Resume
                </button>
              ) : (
                <>
                  <small>{e.round ? "Next round" : "Ready?"}</small>
                  <span key={e.left} className="count">
                    {e.left}
                  </span>
                </>
              )}
            </div>
          )}
          <Effects engine={e} />
        </div>
      </section>
      <div className="rail">
        <Race engine={e} rival={run.rival} name={run.name} />
        <Cue engine={e} />
      </div>
    </main>
  );
}
function App() {
  const [page, show] = useState(spectator ? "board" : admin ? "admin" : "home");
  const [p, prefs] = useState(preferences),
    [all, rows] = useState<Result[]>([]),
    [error, warn] = useState(""),
    [cached, ready] = useState(false);
  const [name, rename] = useState(""),
    [practice, mode] = useState(false),
    [invalid, flag] = useState(false);
  const [run, start] = useState<Run>(),
    [result, report] = useState<Result>();
  const home = page === "home",
    game = page === "game";
  const id =
    game || page === "results" || (page === "board" && result)
      ? (run?.competition ?? competition(p))
      : competition(p);
  const list = activeRuns(all, id);
  const rival =
    !game && (home || page === "name") ? bestRival(list, id) : undefined;
  function go(s: string) {
    sound.stopEffects();
    if ((admin || spectator) && ["home", "name"].includes(s)) {
      location.href = s === "name" ? "/?join" : "/";
      return;
    }
    if (s === "home" || s === "name") {
      rename("");
      mode(false);
      flag(false);
      report(undefined);
      start(undefined);
    }
    show(s);
  }
  function set(next: typeof p) {
    prefs(next);
    try {
      localStorage.setItem("settings", JSON.stringify(next));
    } catch {
      warn("Preferences could not be saved.");
    }
  }
  async function change(
    action: "read" | "add" | "delete" | "clear",
    data: Result[] = [],
  ) {
    try {
      rows(await records(action, data));
    } catch {
      warn(
        "Local database unavailable or invalid data. Changes may not have been saved.",
      );
    }
  }
  useEffect(() => {
    if (location.search === "?join") {
      show("name");
      history.replaceState(null, "", "/");
    }
    const reset = (event: StorageEvent) => {
      if (event.key === "resetSession" && !spectator && !admin) go("home");
    };
    window.addEventListener("storage", reset);
    const refresh = () => {
      void change("read");
      prefs(preferences());
    };
    refresh();
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => ready(true))
        .catch(() => warn("Offline cache unavailable."));
    const stop = watch(refresh);
    return () => {
      stop();
      window.removeEventListener("storage", reset);
    };
  }, []);
  useEffect(() => {
    if (!game || !run?.practice) return;
    let timer: number;
    const reset = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.querySelector(".overlay button")) go("home");
        else reset();
      }, p.timeout * 1000);
    };
    reset();
    window.addEventListener("pointerdown", reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
    };
  }, [game, run, p.timeout]);
  useEffect(() => {
    if (game || spectator || home) return;
    let timer: number;
    function reset() {
      clearTimeout(timer);
      timer = window.setTimeout(() => go("home"), p.timeout * 1000);
    }
    function esc(ev: KeyboardEvent) {
      if (ev.key === "Escape") go("home");
      else reset();
    }
    reset();
    window.addEventListener("keydown", esc);
    window.addEventListener("pointerdown", reset);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("pointerdown", reset);
    };
  }, [page, p.timeout]);
  async function full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      warn("Use browser fullscreen on this device.");
    }
  }
  function begin() {
    const practiceRun = practice && p.practice;
    sound.configure(p, false);
    const key = competition(p);
    start({
      rival: practiceRun ? undefined : bestRival(all, key),
      controls: p.controls,
      name: name.trim(),
      id: crypto.randomUUID(),
      competition: key,
      seed: practiceRun ? crypto.randomUUID() : key,
      practice: practiceRun,
      countdown: p.countdown,
    });
    show("game");
  }
  function finish(r: Result) {
    if (!run?.practice)
      void change("add", [r]).then(() => {
        try {
          localStorage.setItem("finishedRun", r.id);
        } catch {
          /* board polling still runs */
        }
      });
    report(r);
    show("results");
  }
  const mute = p.mute;
  const menu = !game && page !== "results" && page !== "interrupted";
  useEffect(() => {
    if (admin || spectator) return;
    window.addEventListener("click", sound.unlock);
    window.addEventListener("keydown", sound.unlock);
    return () => {
      window.removeEventListener("click", sound.unlock);
      window.removeEventListener("keydown", sound.unlock);
    };
  }, []);
  useEffect(() => {
    if (admin || spectator) return;
    sound.configure(p, menu);
  }, [p, menu]);
  const celebrated = useRef("");
  useEffect(() => {
    if (
      page !== "results" ||
      !result ||
      run?.practice ||
      celebrated.current === result.id
    )
      return;
    const saved = list.some((row) => row.id === result.id);
    const ghost = run?.rival?.timeline[89];
    if (!saved && !(ghost !== undefined && result.total > ghost)) return;
    celebrated.current = result.id;
    const previous = list.find((row) => row.id !== result.id);
    if (victory(result.total, ghost, previous?.total)) sound.play("victory");
  }, [page, result, run, list]);
  return (
    <div
      className={
        "shell " +
        (home ? "home " : "") +
        (p.contrast ? "contrast " : "") +
        (p.reduced ? "still" : "")
      }
    >
      {!game && <Landscape />}
      {!game && (
        <header>
          <button
            className="brand"
            onClick={() => go("home")}
            aria-label="Reflex Arena home"
          >
            <img src="/icons/logo.svg" />
            REFLEX <em>ARENA</em>
          </button>
          <nav>
            {!spectator && !admin && (
              <>
                <button aria-label="Leaderboard" onClick={() => go("board")}>
                  <Trophy />
                  <span>Leaderboard</span>
                </button>
                <i />
                <button
                  aria-label={mute ? "Unmute" : "Mute"}
                  onClick={() => set({ ...p, mute: !mute })}
                >
                  {mute ? <VolumeX /> : <Volume2 />}
                </button>
                <button aria-label="Settings" onClick={() => go("settings")}>
                  <Gear />
                </button>
              </>
            )}
            <button aria-label="Fullscreen" onClick={full}>
              <Maximize />
            </button>
          </nav>
        </header>
      )}
      {error && (
        <div role="alert" onClick={() => warn("")}>
          {error}
        </div>
      )}
      {home ? (
        <main className="hero">
          <div className="eyebrow">
            <span />
            {rival ? "GHOST RIVAL" : "SKILL CHALLENGE"}
            <span />
          </div>
          <h1>
            REFLEX <em>ARENA</em>
          </h1>
          <p>90 seconds. Three challenges. One champion.</p>
          {rival && (
            <div className="challenge">
              <Ghost />
              Beat {rival.name}’s recorded run
            </div>
          )}
          <button className="primary launch" onClick={() => go("name")}>
            <Play fill="currentColor" />
            Start game
          </button>
          <button className="help" onClick={() => go("info")}>
            <CircleHelp />
            How to play
          </button>
        </main>
      ) : game && run ? (
        <Game run={run} end={finish} exit={go} />
      ) : (
        <main
          className={
            (spectator ? "panel spectator " : "panel ") +
            (page === "board"
              ? "wide"
              : page === "results"
                ? "summary"
                : page === "brief"
                  ? "tutorial"
                  : "")
          }
        >
          {!spectator && (
            <button
              className="back"
              onClick={() =>
                go(page === "board" && result ? "results" : "home")
              }
            >
              <ArrowLeft />
              {page === "board" && result ? "Results" : "Home"}
            </button>
          )}
          {page === "name" && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                if (!nickname(name.trim())) flag(true);
                else show("brief");
              }}
            >
              <h2>Enter the arena</h2>
              <label htmlFor="nickname">Nickname</label>
              <input
                id="nickname"
                autoFocus
                autoComplete="off"
                placeholder="Player name"
                value={name}
                onChange={(e) => {
                  rename(e.target.value);
                  flag(false);
                }}
              />
              {invalid && (
                <p role="alert">Use 1–16 letters, digits, spaces, _ or -.</p>
              )}
              {p.practice && (
                <div className="row">
                  <button
                    type="button"
                    aria-pressed={!practice}
                    onClick={() => mode(false)}
                  >
                    Ranked
                  </button>
                  <button
                    type="button"
                    aria-pressed={practice}
                    onClick={() => mode(true)}
                  >
                    Practice
                  </button>
                </div>
              )}
              <p>
                {practice && p.practice
                  ? "Random challenges · Unranked"
                  : "Ranked · Your nickname and score appear on this device."}
              </p>
              {!(practice && p.practice) && (
                <div className="challenge">
                  <Ghost />
                  {rival
                    ? "Ghost Rival · " + rival.name
                    : "Set the first Ghost Rival pace"}
                </div>
              )}
              <button className="primary">
                Continue
                <ChevronRight />
              </button>
            </form>
          )}
          {(page === "info" || page === "brief") && (
            <>
              {page === "brief" && (
                <small>
                  {practice && p.practice
                    ? "Practice"
                    : p.controls === "Mouse + keys"
                      ? "Mouse first · Keys 1–9 in rounds 2 and 3"
                      : "Ranked · " + p.controls + " only"}
                </small>
              )}
              <Brief info={page === "info"} />
              <button
                className="primary"
                onClick={() => (page === "info" ? go("name") : begin())}
              >
                <Play />
                {page === "info" ? "Start game" : "Begin countdown"}
              </button>
            </>
          )}
          {page === "interrupted" && (
            <>
              <h2>Run interrupted</h2>
              <p>
                Ranked play ended when the game lost focus. No score was
                submitted.
              </p>
              <button onClick={() => go("brief")}>Try again</button>
            </>
          )}
          {page === "board" && (
            <Board
              key={id}
              competition={id}
              rows={list}
              spectator={spectator}
              current={run?.practice ? undefined : result?.name}
            />
          )}
          {page === "results" && result && (
            <Report
              rival={run?.rival}
              r={result}
              practice={!!run?.practice}
              rows={list}
              go={go}
            />
          )}
          {(page === "settings" || page === "admin") && (
            <Settings {...{ p, set, admin, all, change, go, full }} />
          )}
        </main>
      )}
      {!game && (
        <footer>
          <span>
            <Radio />
            {id}
          </span>
          <span>
            <Wifi />
            {cached
              ? "Offline ready"
              : import.meta.env.DEV
                ? "Development"
                : "Caching…"}
          </span>
        </footer>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
