import { useEffect, useState } from "react";
import type { Battle } from "./model";
import { duration, type Wave } from "./combat";
export const previewChannel = "reflex-core-preview-1";
export const ttl = 2400;
export type Activity = {
  elapsed: number;
  combo: number;
  hits: number;
  damage: number;
  impact: "hit" | "miss" | "idle";
  pulse: number;
};
export type Packet = Activity & {
  version: 1;
  type: "sample";
  battle: string;
  session: string;
  sequence: number;
  sent: number;
};
export function combo(waves: Wave[], steps: number[], elapsed: number) {
  let streak = 0;
  for (const [i, w] of waves.entries()) {
    if (elapsed < w.start) break;
    if (steps[i] === w.order.length) streak++;
    else if (steps[i] < 0 || elapsed >= w.end) streak = 0;
  }
  return streak;
}
const integer = (n: number, max: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max;
export function accept(
  value: unknown,
  b: Pick<Battle, "id" | "seat" | "state">,
  sequence: number,
  now: number,
): value is Packet {
  const m = value as Packet;
  return (
    !!m &&
    b.state === "Active" &&
    !!b.seat &&
    m.version === 1 &&
    m.type === "sample" &&
    typeof m.battle === "string" &&
    m.battle.length <= 64 &&
    m.battle === b.id &&
    m.session === b.seat.id &&
    integer(m.sequence, 10000) &&
    m.sequence > sequence &&
    integer(m.sent, 8640000000000000) &&
    now >= m.sent - 300 &&
    now - m.sent < ttl &&
    integer(m.elapsed, duration - 1) &&
    integer(m.hits, 23) &&
    integer(m.combo, m.hits) &&
    integer(m.damage, 1500) &&
    integer(m.pulse, 512) &&
    ["hit", "idle", "miss"].includes(m.impact) &&
    Object.keys(m).length === 12
  );
}
export function publish(
  battle: string,
  session: string,
  sample: () => Activity,
) {
  if (battle === "express" || typeof BroadcastChannel === "undefined")
    return () => {};
  const ch = new BroadcastChannel(previewChannel);
  let sequence = 0;
  function send() {
    const activity = sample();
    if (activity.elapsed >= duration || sequence >= 10000) return;
    const packet: Packet = {
      version: 1,
      type: "sample",
      battle,
      session,
      sequence: ++sequence,
      sent: Date.now(),
      ...activity,
    };
    ch.postMessage(packet);
  }
  send();
  const timer = setInterval(send, 200);
  return () => {
    clearInterval(timer);
    ch.close();
  };
}
export function usePreview(b?: Battle) {
  const [packet, set] = useState<Packet>();
  const id = b?.seat?.id;
  useEffect(() => {
    set(undefined);
    if (!b?.seat || typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(previewChannel);
    let sequence = 0,
      timer: number;
    const clear = () => set(undefined);
    ch.onmessage = (e) => {
      if (document.hidden || !accept(e.data, b, sequence, Date.now())) return;
      sequence = e.data.sequence;
      set(e.data);
      window.clearTimeout(timer);
      timer = window.setTimeout(
        clear,
        ttl - Math.max(0, Date.now() - e.data.sent),
      );
    };
    document.addEventListener("visibilitychange", clear);
    return () => {
      ch.close();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", clear);
    };
  }, [b?.id, id]);
  return b && packet && accept(packet, b, 0, Date.now()) ? packet : undefined;
}
