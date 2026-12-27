import { useState } from "react";
const demos = [
  { hint: "Hit the ring. Skip the cross.", choices: ["×", "◎"], answer: [1] },
  {
    hint: "Repeat 2 → 8 → 4 in order.",
    choices: ["8", "4", "2"],
    answer: [2, 0, 1],
  },
  { hint: "Select both triangles.", choices: ["△", "○", "△"], answer: [0, 2] },
];
export function Warmup() {
  const [step, set] = useState(0),
    [picks, mark] = useState<number[]>([]),
    [msg, say] = useState("");
  const demo = demos[step];
  function pick(i: number) {
    if (
      step === 2 ? !demo.answer.includes(i) : demo.answer[picks.length] !== i
    ) {
      say(
        [
          "× Crosses cost points.",
          "× Try again from 2.",
          "× Only triangles match.",
        ][step],
      );
      mark([]);
      return;
    }
    if (picks.length + 1 === demo.answer.length) {
      set(step + 1);
      mark([]);
      say("✓ Correct");
      return;
    }
    mark([...picks, i]);
    say("✓ " + (picks.length + 1) + " of " + demo.answer.length);
  }
  return (
    <details className="warm">
      <summary>Try the controls · no score</summary>
      {demo ? (
        <>
          <p>
            {step + 1} / 3 · {demo.hint}
          </p>
          <div className="row">
            {demo.choices.map((v, i) => (
              <button
                key={step + "-" + i}
                disabled={picks.includes(i)}
                onClick={() => pick(i)}
              >
                {v}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          onClick={() => {
            set(0);
            say("");
          }}
        >
          Try again
        </button>
      )}
      <p role="status">{demo ? msg : "✓ Ready for all three rounds"}</p>
    </details>
  );
}
