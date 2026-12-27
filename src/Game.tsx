import { release } from "./station";
import { useRef, useState, useLayoutEffect } from "react";
import { Pause } from "lucide-react";
import { levels } from "./game/training";
import { Engine } from "./game/engine";
import { mount } from "./game/arena";
import { transmit } from "./event/Live";
import { apply } from "./event/store";
import { names, median, overall, sum, type Result } from "./scoring";
import { instructions } from "./Panels";
import { Race, Cue, Effects } from "./Race";
import type { Run } from "./main";
export default function Game({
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
    () =>
      new Engine(
        run.seed,
        performance.now(),
        run.countdown,
        run.rules,
        run.adaptive,
      ),
  );
  const [, render] = useState(0);
  const refresh = () => render((i) => i + 1);
  useLayoutEffect(() => {
    let done = false,
      interrupted = false;
    const feed = transmit(e, run);
    const dispose = mount(
      ref.current!,
      e,
      run.practice,
      run.controls,
      () => {
        feed.send();
        if (e.phase === "results" && !done) {
          done = true;
          end({
            id: run.id,
            name: run.name,
            seed: run.seed,
            competition: run.competition,
            practice: run.practice || !!run.friend,
            timeline: e.timeline,
            stats: e.stats,
            points: e.points,
            total: sum(e.points),
            accuracy: overall(e.stats),
            median: median(e.stats[0].times),

            scoringVersion: run.rules,
            version: run.rules,
            controls: run.controls,
            events: run.rules === "v3" ? e.events : undefined,
            training: run.adaptive ? e.levels : undefined,
            time: Date.now(),
            complete: true,
          });
        } else refresh();
      },
      () => {
        interrupted = true;
        exit("interrupted");
      },
    );
    return () => {
      run.session?.stop(done);
      feed.stop();
      dispose();
      if (!done && run.cup)
        void apply(run.cup.id, {
          type: "release",
          id: run.id,
          reason: interrupted ? "Focus lost" : "Quit or reset",
        })
          .catch(() => {})
          .finally(() => release(run.id));
      else if (!done) release(run.id);
    };
  }, [run, e]);
  const playing = e.phase === "play";
  return (
    <main className="playLayout">
      <section className="game">
        <div className="hud">
          <small>
            {run.adaptive && e.round === 0
              ? levels[e.levels.at(-1)!]
              : run.practice
                ? "Practice"
                : run.controls}{" "}
            · {e.round + 1}/3
          </small>
          <span className="playName">
            {run.practice ? "Unranked" : run.friend ? "Friend race" : "Ranked"}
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
            {playing
              ? e.elapsed < e.earlyUntil
                ? "Too early · wait"
                : e.hint
              : instructions[e.round]}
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
                  {e.round > 0 && (
                    <small className="recap">
                      Round {e.round} complete · {e.points[e.round - 1]} points
                    </small>
                  )}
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
