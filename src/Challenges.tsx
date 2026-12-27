import { useState } from "react";
import {
  decode,
  encode,
  challengeLink,
  drawCode,
  type Challenge,
} from "./challenge";
import { download } from "./event/store";
import { names, type Result } from "./scoring";

export function Share({
  r,
  controls,
  cup,
}: {
  r: Result;
  controls: string;
  cup?: import("./event/model").Cup;
}) {
  const [msg, say] = useState("");
  let token;
  try {
    token = encode(r, controls, cup);
  } catch {
    return (
      <p>Challenge locked until this stage ends or recording unavailable.</p>
    );
  }
  const link = challengeLink(token);
  return (
    <details className="share">
      <summary>Challenge a friend</summary>
      <p>
        {r.name} · {r.total} pts · {controls} · 90 seconds
      </p>
      <p>
        Shares your alias, seed, controls, scores and ghost. Friend races are
        unranked.
      </p>
      {link ? (
        <>
          {link.length <= 600 ? (
            <canvas
              width="480"
              height="480"
              aria-label="Challenge QR code"
              ref={(el) => {
                if (el) drawCode(el.getContext("2d")!, link, 0, 0, 480);
              }}
            />
          ) : (
            <p>Link too long for a reliable QR. Use the file.</p>
          )}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                say("Link copied");
              } catch {
                say("Copy the link below");
              }
            }}
          >
            Copy challenge link
          </button>
          <input
            aria-label="Challenge link"
            value={link}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        </>
      ) : (
        <p>
          Local station · Send the file and choose Open challenge on another
          copy of the game. QR links require a public HTTPS address.
        </p>
      )}
      <button onClick={() => download("reflex.race", token, "text/plain")}>
        Download challenge
      </button>
      <p role="status">{msg}</p>
    </details>
  );
}
export function ImportRace({
  accept,
  initial,
}: {
  accept: (c: Challenge) => void;
  initial: string;
}) {
  const [error, set] = useState(initial);
  return (
    <>
      <h2>Open challenge</h2>
      <p>
        Load a .race file from another player. Scores are unverified and stay
        out of local rankings.
      </p>
      <label>
        Challenge file
        <input
          type="file"
          accept=".race,text/plain"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 1600) throw Error("File too large.");
              accept(decode((await file.text()).trim()));
            } catch (err) {
              set((err as Error).message);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function Opponent({ c }: { c: Challenge }) {
  return (
    <div className="entry">
      <small>
        FRIEND RACE · UNRANKED · Original {c.controls} · {c.scoringVersion}
      </small>
      <h2>
        {c.name}　<em>{c.total}</em>
      </h2>
      <p>{names.map((n, i) => n + " " + c.points[i]).join(" · ")}</p>
      <p>
        Beat the recorded total on the same seed. Unverified ghost. No
        tournament entry. Auto input accepts mouse, touch and keys 1–9 after
        rings. Different controls are not directly comparable.
      </p>
    </div>
  );
}
