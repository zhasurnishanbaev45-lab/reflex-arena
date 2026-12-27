import { guardedRecovery, inspectSeats } from "../station";
import { useState, useEffect } from "react";
import { download } from "../event/store";
import { createBattle, type Action, type Battle } from "./model";
import { useBattles, apply, add, staged, save } from "./store";
import { Health } from "./Display";
import { scale } from "./combat";
export function CommunityDesk() {
  const { all, battle: b, solo, error } = useBattles();
  const [expected, count] = useState(50),
    [hp, set] = useState(expected * scale),
    [message, tell] = useState("");
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((n) => n + 1);
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  async function act(task: () => Promise<unknown>) {
    try {
      tell("");
      await task();
    } catch (e) {
      tell(String(e));
    }
  }
  function command(x: Battle, a: Action) {
    void act(() =>
      a.type === "recover"
        ? guardedRecovery(() => {
            if (staged(a.id)) throw Error("Retry saved finish before release");
            return apply(x.id, a);
          })
        : apply(x.id, a),
    );
  }
  function management(x: Battle) {
    const pending = x.seat && staged(x.seat.id);
    return (
      <section key={x.id}>
        <h3>
          {x.name} · {x.state}
        </h3>
        {x.id !== "express" && <Health b={x} />}
        <p>
          {x.rules} · {x.policy} · {x.rows.length} finishes ·{" "}
          {x.rows.filter((r) => r.status === "Pending").length} pending
        </p>
        {x.seat ? (
          <>
            <p>Station reserved · {x.seat.name}</p>
            <label>
              Recover evidence
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file)
                    void act(async () => {
                      if (file.size > 100000) throw Error("Invalid evidence");
                      const action = JSON.parse(await file.text());
                      if (action.type !== "finish" || action.id !== x.seat?.id)
                        throw Error("Wrong seat");
                      const reason = prompt(
                        "Reason for emergency evidence recovery",
                      );
                      if (!reason?.trim())
                        throw Error("Recovery reason required");
                      return guardedRecovery(() =>
                        apply(x.id, {
                          type: "finish",
                          id: action.id,
                          at: action.at,
                          trace: action.trace,
                          recovery: reason,
                        }),
                      );
                    });
                }}
              />
            </label>
            {pending ? (
              <button onClick={() => act(() => save(x.id, pending))}>
                Retry saved finish
              </button>
            ) : (
              <button
                onClick={() => {
                  const reason = prompt(
                    "Release interrupted session without credit? Enter recovery reason.",
                  );
                  if (reason)
                    command(x, {
                      type: "recover",
                      id: x.seat!.id,
                      reason,
                      at: Date.now(),
                    });
                }}
              >
                Release interrupted session
              </button>
            )}
          </>
        ) : (
          <>
            {x.id !== "express" && (
              <button
                className="primary"
                onClick={() => {
                  const type =
                    x.state === "Created"
                      ? "start"
                      : x.state === "Active"
                        ? "pause"
                        : x.state === "Paused"
                          ? "resume"
                          : "archive";
                  if (
                    type !== "archive" ||
                    confirm("Archive victory and close this event?")
                  )
                    command(x, { type, at: Date.now() });
                }}
              >
                {x.state === "Created"
                  ? "Start battle"
                  : x.state === "Paused"
                    ? "Resume battle"
                    : x.state === "Victory"
                      ? "Archive victory"
                      : "Pause battle"}
              </button>
            )}
            <details open={x.rows.length > 0}>
              <summary>Review contributions · {x.rows.length}</summary>
              {x.rows
                .slice()
                .reverse()
                .map((r) => (
                  <article key={r.id}>
                    <div>
                      <b>
                        {r.name} · {r.status} · {r.score} pts
                      </b>
                      <p>
                        {r.accuracy}% · {r.objectives}/23 ·{" "}
                        {r.flags.join(" · ")}{" "}
                        {x.id !== "express" &&
                          " · " + r.accepted + " / " + r.damage + " damage"}
                      </p>
                      <div className="row">
                        {(["approve", "reject", "reverse"] as const)
                          .filter((t) =>
                            t === "reverse"
                              ? !x.finisher &&
                                ["Valid", "Approved"].includes(r.status)
                              : r.status === "Pending" &&
                                (t === "reject" || x.state === "Active"),
                          )
                          .map((type) => (
                            <button
                              key={type}
                              onClick={() => {
                                const reason = prompt(
                                  type + " · document reason for " + r.name,
                                );
                                if (reason)
                                  command(x, {
                                    type,
                                    id: r.id,
                                    at: Date.now(),
                                    reason,
                                  });
                              }}
                            >
                              {type}
                            </button>
                          ))}
                      </div>
                    </div>
                  </article>
                ))}
            </details>
            {!x.finisher && x.id !== "express" && (
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Emergency reset? This archives the battle unfinished and closes all reviews.",
                    )
                  ) {
                    const reason = prompt("Emergency reset reason");
                    if (reason)
                      command(x, { type: "reset", at: Date.now(), reason });
                  }
                }}
              >
                Emergency reset
              </button>
            )}
          </>
        )}
        {backup(x)}
      </section>
    );
  }
  function backup(x: Battle) {
    return (
      <button
        key={x.id}
        onClick={() =>
          download("reflex-" + x.id + ".json", JSON.stringify(x, null, 2))
        }
      >
        Export · {x.name}
      </button>
    );
  }
  function attendance(n: number) {
    count(n);
    set(n * scale);
  }
  return (
    <details className="communityDesk">
      <summary>Community Battle · TEMPEST CORE</summary>
      <a
        target="_blank"
        rel="noreferrer"
        href={import.meta.env.BASE_URL + "leaderboard/?core"}
      >
        Open boss display ↗
      </a>
      {(message || error) && <p role="alert">{message || error}</p>}
      {b ? (
        management(b)
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void act(() =>
              add(
                createBattle({
                  id: crypto.randomUUID(),
                  name: String(data.get("title")).trim(),
                  expected,
                  max: hp,
                  policy:
                    data.get("policy") === "manual"
                      ? "Review all"
                      : "Automatic",
                  created: Date.now(),
                }),
              ),
            );
          }}
        >
          <label>
            Battle name
            <input
              required
              name="title"
              maxLength={40}
              defaultValue="Community Showdown"
            />
          </label>
          <label>
            Booth size
            <select
              value={[10, 50, 250].includes(expected) ? expected : 0}
              onChange={(e) => attendance(+e.target.value || 25)}
            >
              <option value={10}>Small · 10</option>
              <option value={50}>Standard · 50</option>
              <option value={250}>Large · 250</option>
              <option value={0}>Custom</option>
            </select>
          </label>
          <label>
            Expected visitors
            <input
              type="number"
              required
              min={1}
              max={5000}
              value={expected || ""}
              onChange={(e) => attendance(+e.target.value)}
            />
          </label>
          <label>
            Starting HP
            <input
              required
              type="number"
              min={1}
              max={10000000}
              value={hp || ""}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <label>
            Core-1 credit
            <select name="policy">
              <option>Hold flags only</option>
              <option value="manual">Review all</option>
            </select>
          </label>
          <button>Create battle</button>
        </form>
      )}
      {all.some((x) => x.id === "express") && management(solo)}
      <details>
        <summary>Battle archives & restore</summary>
        {all.filter((x) => x.state === "Archived").map(backup)}
        <label>
          Restore battle
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file)
                void act(async () => {
                  if (file.size > 30000000) throw Error("File too large");
                  const value = JSON.parse(await file.text());
                  if (!value?.seat) return add(value);
                  return guardedRecovery(async () => {
                    if (await inspectSeats()) throw Error("Station reserved");
                    return add(value);
                  });
                });
            }}
          />
        </label>
      </details>
    </details>
  );
}
