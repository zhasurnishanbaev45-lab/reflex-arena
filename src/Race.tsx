import { Ghost, Zap, Eye, MousePointer2, Crosshair } from "lucide-react";
import { type Engine, rules } from "./game/engine";
import { type Rival, rivalScore, leadChanges } from "./rival";
import { sum } from "./scoring";

export function Race({
  engine: e,
  rival,
  name,
}: {
  engine: Engine;
  rival?: Rival;
  name: string;
}) {
  const score = sum(e.points),
    other = rival ? rivalScore(rival, e.seconds) : 0,
    diff = score - other;
  const changes = rival ? leadChanges(e.timeline, rival) : 0;
  const scale = Math.max(100, Math.ceil(Math.max(score, other) / 250) * 250);
  return (
    <aside className="race" aria-label="Live scores">
      <div className="match">
        <small>
          <Ghost />
          {rival ? "Ghost Rival" : "Solo"}
        </small>
        {rival && (
          <b className={diff > 0 ? "good" : diff < 0 ? "behind" : ""}>
            {diff === 0
              ? "Tied · 0"
              : diff > 0
                ? "Ahead +" + diff
                : "Behind −" + Math.abs(diff)}
          </b>
        )}
      </div>
      {rival && changes > 0 && (
        <small className="swings" key={changes}>
          {changes} lead {changes === 1 ? "change" : "changes"}
        </small>
      )}
      <div className="lanes">
        {[name, ...(rival ? [rival.name] : [])].map((n, i) => {
          const pts = i ? other : score;
          return (
            <div key={i} className="lane">
              <div>
                <span>
                  {i ? "Ghost" : "You"} · {n}
                </span>
                <strong key={pts}>
                  {pts}
                  {!i ? " pts" : ""}
                </strong>
              </div>
              <div className="track">
                <div style={{ width: (100 * pts) / scale + "%" }} />
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
export function Cue({ engine: e }: { engine: Engine }) {
  if (e.phase !== "play") return null;
  if (e.round === 0)
    return (
      <div className="cue">
        <span key={e.stage}>
          <Zap />
          Speed {e.stage} / 3 · {[930, 830, 740][e.stage - 1]} ms
        </span>
        <span
          key={"chain" + e.s.streak}
          className={e.s.streak >= 3 ? "good" : ""}
        >
          {e.s.streak} streak
        </span>
      </div>
    );
  if (e.round === 1)
    return (
      <div className="cue">
        <span>
          {e.elapsed < e.ready ? <Eye /> : <MousePointer2 />}
          {e.s.hits} complete
        </span>
        <div className="steps">
          {e.sequence.map((_, i) => (
            <i
              key={i}
              className={
                i < e.step
                  ? "done"
                  : e.elapsed < e.ready &&
                      i === Math.floor((e.elapsed - e.opened) / 560)
                    ? "watching"
                    : ""
              }
            />
          ))}
        </div>
      </div>
    );
  return (
    <div className="cue">
      <span>
        <Crosshair />
        {e.remaining} left
      </span>
      <span>Wave {e.slot + 1} / 15</span>
    </div>
  );
}
export function Effects({ engine: e }: { engine: Engine }) {
  if (e.phase !== "play") return null;
  if (e.round === 2 && e.elapsed < e.ready)
    return (
      <div className="ruleSplash" key={e.rule}>
        <small>New rule</small>
        <em>{["○", "△", "□"][e.rule]}</em>
        {rules[e.rule]}
      </div>
    );
  const { x, y, id } = e.impact;
  return (
    <>
      {e.feedback !== 0 && e.elapsed < e.feedbackUntil && (
        <div
          className={"impact " + (e.feedback > 0 ? "good" : "bad")}
          key={id}
          style={{ left: x / 6 + "%", top: y / 4.8 + "%" }}
        >
          {e.feedback > 0 ? "✓" : "×"}
          {e.feedback > 0 && e.round !== 1 && (
            <i aria-hidden className="sparks" />
          )}
        </div>
      )}
      {e.round === 1 && e.flash >= 0 && (
        <div
          key={e.flash}
          className="pulseTile"
          style={{
            left: e.targets[e.flash].x / 6 + "%",
            top: e.targets[e.flash].y / 4.8 + "%",
          }}
        />
      )}
      {e.round === 1 && e.next !== Infinity && (
        <div className={"reward " + (e.feedback > 0 ? "good" : "bad")}>
          {e.feedback > 0 ? "✓ Sequence complete" : "× Try again"}
        </div>
      )}
    </>
  );
}
