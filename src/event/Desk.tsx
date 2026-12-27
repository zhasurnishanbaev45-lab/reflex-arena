import { guardedRecovery } from "../station";
import { review } from "../scoring/v3";
import { useState } from "react";
import {
  seedFor,
  official,
  verdict,
  cleared,
  results,
  transition,
  decisions,
  create,
  csv,
  finalists,
  finalStage,
  inputs,
  leaders,
  remaining,
  restoreCup,
  type Cup,
} from "./model";
import { commitResult, pending } from "./pending";
import { apply, download, addCup, useCups } from "./store";
import { Lineup, Championship, useLive, MatchView } from "./Live";
import { downloadCard } from "../card";
const actions = {
  Draft: "Open registration",
  Registration: "Start qualification",
  Qualification: "Close qualification",
  "Qualification closed": "Start final",
  Final: "Complete tournament",
  Completed: "Archive tournament",
  Archived: "",
};
function Exports({ cup: c }: { cup: Cup }) {
  const winner = leaders(c, true)[0];
  return (
    <div className="row">
      <button
        disabled={!!c.seat}
        onClick={() =>
          download("arena-" + c.id + ".json", JSON.stringify(c, null, 2))
        }
      >
        Tournament JSON
      </button>
      <button
        onClick={() => download("arena-" + c.id + ".csv", csv(c), "text/csv")}
      >
        Results CSV
      </button>
      {winner &&
        official(c) &&
        !c.cancelled &&
        ["Completed", "Archived"].includes(c.stage) && (
          <button
            onClick={() =>
              void downloadCard(
                winner,
                "Champion",
                "Tournament winner",
                "Landscape",
                c.controls,
                c.name,
                c,
              )
            }
          >
            Champion card
          </button>
        )}
    </div>
  );
}
export function Desk({ controls }: { controls: string }) {
  const { cup: c, cups, error } = useCups(),
    match = useLive(c);
  const [message, tell] = useState("");
  async function act(fn: () => Promise<unknown>) {
    tell("");
    try {
      await fn();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Could not update the event.");
    }
  }
  const archive = cups.filter((t) => t.stage === "Archived");
  const history = (t: Cup) => (
    <>
      <p>{t.cancelled ? "Stopped during " + t.cancelled : "Final results"}</p>
      {!t.cancelled && <Championship cup={t} />}
      <details>
        <summary>Qualification results</summary>
        {leaders(t, false).map((r) => (
          <article key={r.id}>
            {r.name} · {r.total}
          </article>
        ))}
      </details>
      <Exports cup={t} />
    </>
  );
  return (
    <div className="desk">
      <small>LIVE ARENA　/　{c?.stage ?? "Operator"}</small>
      {match && <MatchView match={match} />}
      {c ? (
        <>
          <h2>{c.name}</h2>
          <p>
            {c.controls} · {c.limit} attempts each · Top {c.places} advance ·{" "}
            {c.scoringVersion ?? "v2"}
          </p>
          {(c.stage === "Registration" ||
            (c.stage === "Qualification" && c.late)) && (
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                const f = ev.currentTarget;
                const name = String(new FormData(f).get("alias"));
                void act(async () => {
                  await apply(c.id, { type: "register", name });
                  f.reset();
                });
              }}
            >
              <label>
                Public alias
                <input name="alias" required maxLength={16} />
              </label>
              <button>Register player</button>
            </form>
          )}
          {c.stage === "Completed" ? (
            <Championship cup={c} />
          ) : finalStage(c) || c.stage === "Qualification closed" ? (
            <Lineup cup={c} />
          ) : null}
          {[...c.qualifying, ...c.final]
            .filter((r) => review(r.stats).length)
            .map((r) => (
              <p key={r.id}>
                FLAGGED · {r.name} · {review(r.stats).join(" · ")} · {r.id} ·{" "}
                {verdict(c, r)}
                {verdict(c, r) === "Pending" &&
                  (["Qualification", "Qualification closed"].includes(
                    c.stage,
                  ) ||
                    c.stage === "Final") &&
                  (["Approved", "Rejected"] as const).map((decision) => (
                    <button
                      key={decision}
                      onClick={() => {
                        const reason = prompt(
                          decision + " · reason for " + r.name,
                        );
                        if (reason)
                          void act(() =>
                            apply(c.id, {
                              type: "review",
                              id: r.id,
                              decision,
                              reason,
                              at: Date.now(),
                            }),
                          );
                      }}
                    >
                      {decision === "Approved" ? "Approve" : "Reject"} ·{" "}
                      {r.name}
                    </button>
                  ))}
              </p>
            ))}
          {results(c).some((r) => !cleared(c, r)) && (
            <div>
              <b>Provisional standings · review outstanding</b>
              <h3>Cleared standings</h3>
              {results(c)
                .filter((r) => cleared(c, r))
                .filter(
                  (r, i, rows) =>
                    rows.findIndex((x) => x.name === r.name) === i,
                )
                .map((r, i) => (
                  <p key={r.id}>
                    #{i + 1} · {r.name} · {r.total}
                  </p>
                ))}
            </div>
          )}
          <details open={!finalStage(c)}>
            <summary>Qualification · {c.roster.length} registered</summary>
            {leaders(c, false).map((r, i) => (
              <article key={r.id}>
                <b>
                  #{i + 1}　{r.name}
                </b>
                <span>
                  {c.qualifying.filter((x) => x.name === r.name).length +
                    c.dnfs.filter(
                      (d) =>
                        d.stage === "Qualification" &&
                        !d.restoration &&
                        d.name === r.name,
                    ).length}
                  /{c.limit} attempts
                </span>
                <strong>{r.total}</strong>
              </article>
            ))}
            {c.roster
              .filter((n) => !c.qualifying.some((r) => r.name === n))
              .map((n) => (
                <article key={n}>
                  {n}
                  <span>Waiting</span>
                </article>
              ))}
          </details>
          <details>
            <summary>Participants and decisions</summary>
            {c.people.map((p) => (
              <div key={p.id}>
                <p>
                  #{p.id} · {p.name} · {p.status || p.finalStatus || "Eligible"}
                </p>
                {!c.seat &&
                  c.stage !== "Completed" &&
                  (["Rename", "Hide", ...decisions] as const).map(
                    (decision) => (
                      <button
                        key={decision}
                        onClick={() => {
                          const alias =
                            decision === "Rename"
                              ? prompt("Correct alias")?.trim()
                              : undefined;
                          const reason = prompt("Operator reason")?.trim();
                          if (
                            reason &&
                            confirm(
                              decision +
                                " " +
                                p.name +
                                "?" +
                                (c.stage === "Qualification closed"
                                  ? " Next eligible qualifier advances automatically."
                                  : ""),
                            )
                          )
                            void act(() =>
                              apply(c.id, {
                                type: "manage",
                                person: p.id,
                                decision,
                                alias,
                                reason,
                                at: Date.now(),
                              }),
                            );
                        }}
                      >
                        {decision} · {p.name}
                      </button>
                    ),
                  )}
              </div>
            ))}
            {c.journal.map(
              (a, i) =>
                a.type === "manage" && (
                  <p key={i}>
                    {new Date(a.at).toLocaleString()} · #{a.person} ·{" "}
                    {a.decision} · {a.reason}
                  </p>
                ),
            )}
          </details>
          {c.dnfs.map((d) => (
            <div key={d.id}>
              <p>
                DNF · {d.stage} · {d.name} · {d.id} {d.reason}
              </p>
              {d.restoration ? (
                <p>
                  Restored · {d.restoration.reason} ·{" "}
                  {new Date(d.restoration.at).toLocaleString()}
                </p>
              ) : (
                d.stage === c.stage &&
                !c.seat && (
                  <button
                    onClick={() => {
                      const reason = prompt(
                        "Reason for restoring this attempt",
                      )?.trim();
                      if (
                        reason &&
                        confirm("Restore attempt for " + d.name + "?")
                      )
                        void act(() =>
                          apply(c.id, {
                            type: "restore",
                            id: d.id,
                            reason,
                            at: Date.now(),
                          }),
                        );
                    }}
                  >
                    Restore attempt · {d.name}
                  </button>
                )
              )}
            </div>
          ))}
          {c.seat && (
            <label>
              Review emergency result
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file)
                    void act(async () => {
                      if (file.size > 1000000) throw Error("File too large");
                      const item = JSON.parse(await file.text());
                      if (item?.cup !== c.id || item.result?.id !== c.seat?.id)
                        throw Error("Wrong reservation");
                      item.result.seed = item.result.competition = seedFor(c);
                      transition(c, { type: "finish", result: item.result });
                      if (
                        confirm(
                          "Commit trusted recovery for " +
                            item.result.name +
                            " · " +
                            item.result.total +
                            " points · " +
                            item.result.id +
                            "?",
                        )
                      )
                        await guardedRecovery(() =>
                          commitResult(c.id, item.result),
                        );
                    });
                }}
              />
            </label>
          )}
          {c.seat ? (
            <button
              onClick={() => {
                if (pending(c.seat!.id))
                  return alert(
                    "Pending result. Reopen player window to recover.",
                  );
                if (
                  confirm("Release the station and record this attempt as DNF?")
                )
                  void act(() =>
                    guardedRecovery(() => {
                      if (pending(c.seat!.id))
                        throw Error("Recover pending result first");
                      return apply(c.id, {
                        type: "release",
                        id: c.seat!.id,
                        reason: "Station released",
                      });
                    }),
                  );
              }}
            >
              Release station · {c.seat.name}
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => {
                if (confirm(actions[c.stage] + "? This step cannot be undone."))
                  void act(() =>
                    apply(c.id, { type: "advance", from: c.stage }),
                  );
              }}
            >
              {actions[c.stage]}
            </button>
          )}
          <Exports cup={c} />
          {!c.seat && c.stage !== "Completed" && (
            <details>
              <summary>Stop event</summary>
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(
                      "End this event without a champion and archive its results?",
                    )
                  )
                    void act(() => apply(c.id, { type: "retire" }));
                }}
              >
                End without winner
              </button>
            </details>
          )}
        </>
      ) : (
        <details>
          <summary>Create tournament</summary>
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              const data = new FormData(ev.currentTarget);
              void act(() =>
                addCup(
                  create({
                    id: crypto.randomUUID(),
                    name: String(data.get("title")),
                    late: data.has("late"),
                    controls: String(data.get("input")),
                    limit: Number(data.get("limit")),
                    places: Number(data.get("places")),
                  }),
                ),
              );
            }}
          >
            <label>
              Tournament name
              <input name="title" maxLength={40} required />
            </label>
            <label>
              Event controls
              <select name="input" defaultValue={controls}>
                {inputs.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Qualification attempts
              <input
                type="number"
                name="limit"
                defaultValue={2}
                min={1}
                max={32}
                required
              />
            </label>
            <label>
              Finalists
              <input
                type="number"
                name="places"
                defaultValue={4}
                min={1}
                max={32}
                required
              />
            </label>
            <label>
              <input type="checkbox" name="late" />
              Allow registration through qualification
            </label>
            <button>Create draft</button>
          </form>
        </details>
      )}
      {(message || error) && <p role="alert">{message || error}</p>}
      <details>
        <summary>Event history · {archive.length}　/　Restore</summary>
        {archive.map((t) => (
          <details key={t.id}>
            <summary>
              {t.name} · {t.id.slice(0, 6)}
            </summary>
            {history(t)}
          </details>
        ))}
        <label>
          Restore tournament
          <input
            type="file"
            accept=".json"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              ev.target.value = "";
              if (!file) return;
              void act(async () => {
                if (file.size > 20000000) throw Error("Backup exceeds 20 MB.");
                const cup = restoreCup(JSON.parse(await file.text()));
                if (confirm("Restore " + cup.name + " · " + cup.stage + "?")) {
                  await addCup(cup);
                  tell("Restored " + cup.name);
                }
              });
            }}
          />
        </label>
      </details>
    </div>
  );
}
export function Entry({ cup: c, name }: { cup: Cup; name: string }) {
  return (
    <div className="entry">
      <small>
        {c.name}　/　{c.stage} · {c.controls}
      </small>
      {c.stage === "Qualification" || c.stage === "Final" ? (
        <p>
          {c.stage === "Final" ? "Finalists only" : "Registered players"} ·{" "}
          {remaining(c, name)} attempts left
        </p>
      ) : (
        <p>Ranked play is closed.</p>
      )}
      {c.stage === "Final" && <p>{finalists(c).join(" · ")}</p>}
    </div>
  );
}
