import { busy, ownership } from "./ownership";
import { useEffect, useState } from "react";
import { transact } from "./event/store";
import { transaction } from "./community/store";
import { records } from "./storage";
import { valid, type Result } from "./scoring";

export const lockName = "reflex-play-station-1";
const pendingKey = "reflex-heat-finish-1";
const owner = ownership();
let unlock: (() => void) | undefined;
export const owns = owner.matches;
export function release(id: string) {
  if (owner.drop(id)) {
    unlock?.();
    unlock = undefined;
  }
}
export function pendingHeat() {
  const data = localStorage.getItem(pendingKey);
  if (!data) return;
  const result = JSON.parse(data);
  if (!valid(result))
    throw Error(
      "Invalid pending heat. Preserve the profile and contact staff.",
    );
  return result as Result;
}
export async function writeHeat(r: Result) {
  if (!valid(r)) throw Error("Invalid heat result");
  try {
    localStorage.setItem(pendingKey, JSON.stringify(r));
  } catch {
    /* quota may still allow IndexedDB */
  }
  const rows = await records("add", [r]);
  const saved = rows.find((x) => x.id === r.id);
  if (!saved || JSON.stringify(saved) !== JSON.stringify(r))
    throw Error("Conflicting heat result");
  try {
    if (pendingHeat()?.id === r.id) localStorage.removeItem(pendingKey);
  } catch {
    /* safe to retry */
  }
  return rows;
}
// The browser owns the outer mutex. Existing durable seats fence unfinished
// commits across page destruction. Never hold a database transaction across awaits.
export async function inspectSeats() {
  const [cups, events] = await Promise.all([transact(), transaction()]);
  return cups.find((x) => x.seat)?.seat ?? events.find((x) => x.seat)?.seat;
}
export function reserve(id: string) {
  return new Promise<void>((resolve, reject) => {
    if (!navigator.locks)
      return reject(
        Error(
          "Station locking requires a current browser on HTTPS or localhost.",
        ),
      );
    void navigator.locks
      .request(
        lockName,
        { mode: "exclusive", ifAvailable: true },
        async (lock) => {
          if (!lock) throw Error(busy);
          if (await inspectSeats()) throw Error(busy);
          const pending = pendingHeat();
          if (pending) await writeHeat(pending);
          owner.claim(id);
          const held = new Promise<void>((done) => {
            unlock = done;
          });
          resolve();
          await held;
        },
      )
      .catch(reject);
  });
}
export async function guardedRecovery<T>(action: () => Promise<T>) {
  if (!navigator.locks) throw Error("Station locking unavailable");
  return navigator.locks.request(
    lockName,
    { ifAvailable: true },
    async (lock) => {
      if (!lock) throw Error(busy);
      return action();
    },
  );
}
export function useStation() {
  const [status, set] = useState("Checking station…");
  useEffect(() => {
    let live = true,
      running = false;
    async function check() {
      if (running) return;
      running = true;
      try {
        const seat = await inspectSeats();
        const locks = await navigator.locks.query();
        const active = locks.held?.some((l) => l.name === lockName);
        const heat = pendingHeat();
        if (live)
          set(
            heat
              ? "Heat save pending · " + heat.name
              : active
                ? "Station occupied" + (seat ? " · " + seat.name : "")
                : seat
                  ? "Reserved · " + seat.name + " · check recovery"
                  : "Station ready",
          );
      } catch {
        if (live) set("Check station storage and browser permissions");
      } finally {
        running = false;
      }
    }
    void check();
    const timer = setInterval(check, 2000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  return status;
}
