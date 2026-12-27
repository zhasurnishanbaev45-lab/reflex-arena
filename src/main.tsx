import { reserve, release, owns, writeHeat } from "./station";
import { Player } from "./community/Player";
import { Tv } from "./community/Display";
import { saveTraining } from "./trainingHistory";
import { Warmup } from "./Warmup";
import { study, Survey } from "./Playtest";
import { decode, type Challenge } from "./challenge";
import { ImportRace, Opponent } from "./Challenges";
import { apply, useCups } from "./event/store";
import { commitResult, pending as pendingResult } from "./event/pending";
import { download } from "./event/store";
import { released } from "./challenge";
import { results, seedFor, type Cup } from "./event/model";
import { Entry } from "./event/Desk";
import { Broadcast } from "./event/Live";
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
  ChevronRight,
  Radio,
} from "lucide-react";
import "@fontsource-variable/space-grotesk";
import "@fontsource/orbitron/latin-900.css";
import "./style.css";
import { sound, victory } from "./sound";
import { type Result, nickname, activeRuns } from "./scoring";
import { competition, preferences, records, watch } from "./storage";
import { Board, Report, Settings, Brief } from "./Panels";
import { bestRival, type Rival } from "./rival";
import { Ghost } from "lucide-react";
import "./upgrade.css";
import "./edition.css";
import "./community/style.css";
import Landscape from "./Landscape";

const base = import.meta.env.BASE_URL;
const route = location.pathname
  .slice(base.length)
  .replace(/\/(index\.html)?$/, "");
const spectator = route === "leaderboard";
const admin = route === "admin";
export type Run = {
  rules: "v2" | "v3";
  adaptive: boolean;
  session?: ReturnType<typeof study>;
  friend?: Challenge;
  cup?: Cup;
  label: string;
  id: string;
  name: string;
  competition: string;
  seed: string;
  practice: boolean;
  countdown: number;
  controls: string;
  rival?: Rival;
};

function App() {
  const [page, show] = useState(spectator ? "board" : admin ? "admin" : "home");
  const [p, prefs] = useState(preferences),
    [all, rows] = useState<Result[]>([]),
    [error, warn] = useState(""),
    [cached, ready] = useState(false),
    [pending, updatePending] = useState(false);
  const [adaptive, train] = useState(false);
  const [consent, allowStudy] = useState(false);
  const [name, rename] = useState(""),
    [practice, mode] = useState(false),
    [invalid, flag] = useState(false);
  const [run, start] = useState<Run>(),
    [result, report] = useState<Result>();
  const short = page === "boss" || page === "express";
  const home = page === "home",
    game = page === "game";
  const [friend, challenge] = useState<Challenge>();
  const [loadError, invalidLink] = useState("");
  function accept(c: Challenge) {
    challenge(c);
    rename("");
    mode(false);
    report(undefined);
    start(undefined);
    show("name");
  }
  const { cup, cups, error: cupError } = useCups();
  const event = friend || cup?.stage === "Draft" ? undefined : cup;
  const selected =
    run?.cup && (game || !!result)
      ? (cups.find((c) => c.id === run.cup?.id) ?? run.cup)
      : event;
  const id =
    game || page === "results" || (page === "board" && result)
      ? (run?.competition ?? competition(p))
      : event
        ? seedFor(event)
        : competition(p);
  const list = selected
    ? results(selected, id === seedFor(selected, true))
    : activeRuns(all, id);
  const rival =
    !game && (home || page === "name") ? bestRival(list, id) : undefined;
  function go(s: string) {
    warn("");
    sound.stopEffects();
    if ((admin || spectator) && ["home", "name"].includes(s)) {
      location.href = base + (s === "name" ? "?join" : "");
      return;
    }
    if (s === "home" || s === "name") {
      allowStudy(false);
      train(false);
      challenge(undefined);
      invalidLink("");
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
      return true;
    } catch {
      warn(
        "Local database unavailable or invalid data. Changes may not have been saved.",
      );
    }
  }
  useEffect(() => {
    function openLink() {
      if (!admin && !spectator && location.hash.startsWith("#race=")) {
        const token = location.hash.slice(6);
        history.replaceState(null, "", base);
        try {
          accept(decode(token));
        } catch (e) {
          invalidLink((e as Error).message);
          show("import");
        }
      }
    }
    if (!game && !short) openLink();
    if (!game && !short) window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, [game, short]);
  useEffect(() => {
    if (location.search === "?join") {
      show("name");
      history.replaceState(null, "", base);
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
        .register(base + "sw.js", { updateViaCache: "none" })
        .then((reg) => {
          const observe = () => {
            if (reg.waiting && navigator.serviceWorker.controller)
              updatePending(true);
            const worker = reg.installing;
            worker?.addEventListener("statechange", () => {
              if (
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                updatePending(true);
              if (worker.state === "redundant" && !reg.active)
                warn("Offline installation failed. Check storage and reload.");
            });
          };
          observe();
          reg.addEventListener("updatefound", observe);
          return navigator.serviceWorker.ready;
        })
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
    if (short || game || spectator || home || admin) return;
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
  const [Game, loadGame] = useState<typeof import("./Game").default>();
  useEffect(() => {
    if (Game || !(page === "name" || page === "brief")) return;
    let alive = true;
    import("./Game")
      .then((module) => {
        if (alive) loadGame(() => module.default);
      })
      .catch(() => {
        if (alive)
          warn(
            "Cannot load standard game. Check offline installation and reload.",
          );
      });
    return () => {
      alive = false;
    };
  }, [page, Game]);
  const starting = useRef(false);
  const [launching, launch] = useState(false);
  useEffect(() => {
    const returned = (ev: PageTransitionEvent) => {
      if (ev.persisted) location.reload();
    };
    window.addEventListener("pageshow", returned);
    return () => window.removeEventListener("pageshow", returned);
  }, []);
  const [unsaved, hold] = useState<{ cup: string; result: Result }>();
  const [failed, failSave] = useState(false);
  async function persist(
    item: { cup: string; result: Result },
    current = false,
  ) {
    hold(item);
    failSave(false);
    try {
      if (item.cup) await commitResult(item.cup, item.result);
      else {
        if (!owns(item.result.id)) {
          failSave(true);
          return;
        }
        rows(await writeHeat(item.result));
        try {
          localStorage.setItem("finishedRun", item.result.id);
        } catch {
          /* polling */
        }
      }
      release(item.result.id);
      hold(undefined);
      if (current) {
        report(item.result);
        show("results");
      } else warn("Pending tournament result recovered.");
    } catch {
      if (item.cup) release(item.result.id);
      failSave(true);
    }
  }
  const checked = useRef("");
  useEffect(() => {
    if (
      !admin &&
      !spectator &&
      !game &&
      cup?.seat &&
      checked.current !== cup.seat.id &&
      !unsaved
    ) {
      checked.current = cup.seat.id;
      const result = pendingResult(cup.seat.id);
      if (result?.id === cup.seat.id) void persist({ cup: cup.id, result });
    }
  }, [cup, game]);

  async function begin() {
    if (!Game || starting.current || unsaved) return;
    if (
      friend &&
      cup &&
      [seedFor(cup, true), seedFor(cup, false)].includes(friend.seed) &&
      !released(cup, friend.seed)
    ) {
      warn("Active tournament schedule. Friend race locked.");
      return;
    }
    if (cupError && !practice && !friend) {
      warn(
        "Station storage unavailable. Ask staff to check browser permissions.",
      );
      return;
    }
    starting.current = true;
    launch(true);
    warn("");
    const practiceRun = practice && p.practice;
    const id = crypto.randomUUID();
    try {
      await reserve(id);
      const reserved =
        event && !practiceRun
          ? await apply(event.id, {
              type: "reserve",
              name,
              id,
              seed: seedFor(event),
            })
          : undefined;
      const key =
        friend?.seed ?? (reserved ? seedFor(reserved) : competition(p));
      sound.configure(document.hidden ? { ...p, mute: true } : p, false);
      start({
        rules:
          friend?.scoringVersion ??
          (reserved
            ? (reserved.scoringVersion ?? "v2")
            : practiceRun
              ? "v3"
              : p.scoringVersion),
        adaptive: practiceRun && adaptive,
        session: practiceRun && consent ? study(!!result) : undefined,
        id,
        friend,
        cup: reserved,
        label: friend
          ? "Friend race · Unranked"
          : practiceRun
            ? "Practice"
            : reserved
              ? reserved.name + " · " + reserved.stage
              : p.event,
        rival:
          friend ??
          (practiceRun
            ? undefined
            : bestRival(reserved ? results(reserved) : all, key)),
        controls:
          friend || practiceRun ? "Any" : (reserved?.controls ?? p.controls),
        name: reserved?.seat?.name ?? name.trim(),
        competition: key,
        seed: practiceRun ? crypto.randomUUID() : key,
        practice: practiceRun,
        countdown: reserved ? 3 : p.countdown,
      });
      show("game");
    } catch (e) {
      release(id);
      warn(e instanceof Error ? e.message : "Station unavailable.");
    } finally {
      starting.current = false;
      launch(false);
    }
  }
  function finish(r: Result) {
    if (!owns(r.id)) return;
    if (r.training && !run?.session && !saveTraining(r))
      warn("Training history unavailable.");
    if (run?.cup) {
      show("saving");
      void persist({ cup: run.cup.id, result: r }, true);
      return;
    }
    if (!run?.practice && !run?.friend) {
      show("saving");
      void persist({ cup: "", result: r }, true);
      return;
    }
    release(r.id);
    report(r);
    show("results");
  }
  const mute = p.mute;
  const menu = !short && !game && page !== "results" && page !== "interrupted";
  useEffect(() => {
    if (admin || spectator) return;
    window.addEventListener("click", sound.unlock);
    window.addEventListener("touchend", sound.unlock, { passive: true });
    window.addEventListener("keydown", sound.unlock);
    return () => {
      window.removeEventListener("click", sound.unlock);
      window.removeEventListener("touchend", sound.unlock);
      window.removeEventListener("keydown", sound.unlock);
    };
  }, []);
  useEffect(() => {
    if (admin || spectator) return;
    const sync = () =>
      sound.configure(document.hidden ? { ...p, mute: true } : p, menu);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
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
  if (launching)
    return (
      <main className="shell">
        <p role="status">Reserving station…</p>
      </main>
    );
  if (spectator && location.search === "?core")
    return (
      <div
        className={
          (p.contrast ? "contrast " : "") +
          (p.reduced ? "still" : p.shake ? "shake" : "")
        }
      >
        <Tv />
      </div>
    );
  if (short)
    return (
      <div
        className={
          (p.contrast ? "contrast " : "") +
          (p.reduced ? "still" : p.shake ? "shake" : "")
        }
      >
        <Player
          soloMode={page === "express"}
          home={() => go("home")}
          mute={p.mute}
          toggle={() => set({ ...p, mute: !mute })}
        />
      </div>
    );
  if (unsaved)
    return (
      <main className="shell">
        <section className="panel">
          <h2>{failed ? "Result unsaved" : "Saving result…"}</h2>
          <p>
            {unsaved.result.name} · {unsaved.result.total} points · Pending
            confirmation
          </p>
          <p>
            Keep this window open. Closing may lose this result. Contact the
            operator.
          </p>
          {failed && (
            <button
              onClick={() =>
                void persist(unsaved, run?.id === unsaved.result.id)
              }
            >
              Retry save
            </button>
          )}
          <button
            onClick={() =>
              download(
                "emergency.json",
                JSON.stringify(
                  !unsaved.cup
                    ? [unsaved.result]
                    : {
                        ...unsaved,
                        result: {
                          ...unsaved.result,
                          seed: undefined,
                          competition: undefined,
                        },
                      },
                ),
              )
            }
          >
            Emergency export · Operator only
          </button>
        </section>
      </main>
    );
  return (
    <div
      className={
        "shell " +
        (home ? "home " : "") +
        (p.contrast ? "contrast " : "") +
        (p.reduced ? "still" : p.shake ? "shake" : "")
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
            <img alt="" src={base + "icons/logo.svg"} />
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
      {cupError && <p role="alert">{cupError}</p>}
      {error && (
        <div role="alert" onClick={() => warn("")}>
          {error}
        </div>
      )}
      {home ? (
        <main className="hero">
          <div className="eyebrow">
            <span />
            {event
              ? event.name + " / " + event.stage
              : rival
                ? "GHOST RIVAL"
                : "COMMUNITY SHOWDOWN　/　3.4"}
            <span />
          </div>
          <h1>
            REFLEX <em>ARENA</em>
          </h1>
          <p>
            Fight Tempest Core together. Your damage carries over to the next
            player.
          </p>
          {rival && (
            <div className="challenge">
              <Ghost />
              Beat {rival.name}’s recorded run
            </div>
          )}
          <div className="doors">
            <button className="primary launch" onClick={() => go("name")}>
              <Play fill="currentColor" />
              Start game
            </button>
            <button
              className="coreDoor"
              onClick={() => {
                sound.play("countdown");
                go("boss");
              }}
            >
              <span>◈</span> Community Battle
            </button>
          </div>
          <div className="row">
            <button className="help" onClick={() => go("express")}>
              Express · 51s
            </button>
            <button
              className="help"
              onClick={() =>
                event ? go("name") : location.assign(base + "admin/")
              }
            >
              Tournament
            </button>
            <button className="help" onClick={() => go("info")}>
              <CircleHelp />
              How to play
            </button>
            <button className="help" onClick={() => go("import")}>
              <Ghost />
              Open challenge
            </button>
          </div>
        </main>
      ) : game && run && Game ? (
        <Game run={run} end={finish} exit={go} />
      ) : (
        <main
          className={
            (spectator ? "panel spectator " : "panel ") +
            (admin
              ? "wide"
              : page === "board"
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
          {page === "import" && (
            <ImportRace accept={accept} initial={loadError} />
          )}
          {page === "name" && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                if (!nickname(name.trim())) flag(true);
                else if (event?.stage === "Registration" && !practice) {
                  void apply(event.id, { type: "register", name })
                    .then(() => {
                      warn("");
                      show("registered");
                    })
                    .catch((e) => warn(e.message));
                } else show("brief");
              }}
            >
              <h2>Enter the arena</h2>
              {friend && <Opponent c={friend} />}
              {event && <Entry cup={event} name={name} />}
              <label htmlFor="nickname">Nickname</label>
              <input
                id="nickname"
                autoFocus
                placeholder="Player name"
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  rename(e.target.value);
                  flag(false);
                }}
              />
              {invalid && (
                <p role="alert">Use 1–16 letters, digits, spaces, _ or -.</p>
              )}
              {!friend && p.practice && (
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
                {friend
                  ? "Choose your own public alias."
                  : practice && p.practice
                    ? "Random challenges · Unranked"
                    : "Ranked · Your nickname and score appear on this device. Starting a tournament countdown uses an attempt, even if interrupted."}
              </p>
              {!friend && practice && p.practice && (
                <label className="consent">
                  Adaptive training · ring size adjusts every nine waves. Local
                  progress saved unless anonymous.
                  <input
                    aria-label="Adaptive training"
                    type="checkbox"
                    checked={adaptive}
                    onChange={(e) => train(e.target.checked)}
                  />
                </label>
              )}
              {!friend && practice && p.practice && (
                <label className="consent">
                  Include this practice and replays in anonymous local playtest
                  totals (optional)
                  <input
                    aria-label="Anonymous playtest"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => allowStudy(e.target.checked)}
                  />
                </label>
              )}
              {!friend && !(practice && p.practice) && (
                <div className="challenge">
                  <Ghost />
                  {rival
                    ? "Ghost Rival · " + rival.name
                    : "Set the first Ghost Rival pace"}
                </div>
              )}
              <button className="primary">
                {event?.stage === "Registration" && !practice
                  ? "Register"
                  : "Continue"}
                <ChevronRight />
              </button>
              {event?.stage !== "Registration" && (
                <button
                  type="button"
                  disabled={!Game}
                  className="skip"
                  onClick={() =>
                    nickname(name.trim()) ? void begin() : flag(true)
                  }
                >
                  Skip guide · Start now
                </button>
              )}
            </form>
          )}
          {page === "registered" && (
            <>
              <h2>Registered · {name}</h2>
              <p>Return when qualification opens.</p>
              <button onClick={() => go("name")}>Next player</button>
            </>
          )}
          {(page === "info" || page === "brief") && (
            <>
              {page === "brief" && (
                <small>
                  {friend
                    ? "Unranked · Mouse, touch or keys 1–9 after rings · Original " +
                      friend.controls
                    : practice && p.practice
                      ? "Practice"
                      : (event?.controls ?? p.controls) === "Mouse + keys"
                        ? "Mouse first · Keys 1–9 in rounds 2 and 3"
                        : "Ranked · " +
                          (event?.controls ?? p.controls) +
                          " only"}
                </small>
              )}
              <Brief info={page === "info"} />
              <Warmup />
              <button
                className="primary"
                disabled={page === "brief" && !Game}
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
                submitted.{" "}
                {run?.cup ? "This tournament attempt counts as DNF." : ""}
              </p>
              <button onClick={() => go("brief")}>Try again</button>
            </>
          )}
          {page === "board" && spectator && (
            <Broadcast key={event?.stage} cup={event} rows={list} id={id} />
          )}
          {page === "board" && !spectator && (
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
              r={
                [
                  ...(selected?.qualifying ?? []),
                  ...(selected?.final ?? []),
                ].find((r) => r.id === result.id) ?? result
              }
              controls={run?.practice ? "Any" : (run?.controls ?? p.controls)}
              friend={!!run?.friend}
              eventName={run?.cup?.name}
              cup={run?.cup ? selected : undefined}
              practice={!!run?.practice}
              rows={list}
              go={go}
            />
          )}
          {page === "results" && run?.session && (
            <Survey session={run.session} />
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
            {selected
              ? selected.name +
                " · " +
                selected.stage +
                " · " +
                selected.controls
              : id}
          </span>
          <span>
            <Wifi />
            {pending && (
              <small>
                Update ready · Close all arena tabs between sessions
              </small>
            )}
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
