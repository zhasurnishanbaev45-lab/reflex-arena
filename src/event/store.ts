import { useEffect, useState } from "react";
import {
  seedFor,
  restoreCup,
  transition,
  type Action,
  type Cup,
} from "./model";
let connection: Promise<IDBDatabase> | undefined;
function open() {
  return (connection ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("reflex-live", 2);
    r.onupgradeneeded = (event) => {
      if (!event.oldVersion) {
        r.result.createObjectStore("cups", { keyPath: "id" });
        return;
      }
      const tx = r.transaction!;
      const cursor = tx.objectStore("cups").openCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        try {
          const { seat, ...backup } = row.value;
          let cup = restoreCup(backup);
          if (seat)
            cup = transition(cup, {
              type: "reserve",
              name: seat.name,
              id: seat.id,
              seed: seedFor(cup),
            });
          row.update(cup);
          row.continue();
        } catch {
          tx.abort();
        }
      };
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => {
        r.result.close();
        connection = undefined;
      };
      resolve(r.result);
    };
    r.onerror = () => {
      connection = undefined;
      reject(r.error);
    };
  }));
}
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("reflex-cups")
    : null;
const changed = "cupsChanged";
export const current = (cups: Cup[]) =>
  cups.find((c) => c.stage !== "Archived");
export async function transact(edit?: (all: Cup[]) => Cup) {
  const db = await open();
  return new Promise<Cup[]>((resolve, reject) => {
    const tx = db.transaction("cups", edit ? "readwrite" : "readonly");
    const store = tx.objectStore("cups"),
      read = store.getAll();
    let next: Cup[];
    tx.onabort = () =>
      reject(tx.error ?? new Error("Could not save tournament."));
    read.onsuccess = () => {
      next = read.result;
      if (!edit) return;
      try {
        const cup = edit(next);
        store.put(cup);
        next = [cup, ...next.filter((c) => c.id !== cup.id)];
      } catch (error) {
        reject(error);
        tx.abort();
      }
    };
    tx.oncomplete = () => {
      if (edit) {
        window.dispatchEvent(new Event(changed));
        channel?.postMessage("refresh");
      }
      resolve(next);
    };
  });
}
export const addCup = (cup: Cup) =>
  transact((all) => {
    if (all.some((c) => c.id === cup.id))
      throw Error("This event already exists. No data was replaced.");
    if (current(all) && cup.stage !== "Archived")
      throw Error("Archive the active event first.");
    return cup;
  });
export async function apply(id: string, action: Action) {
  const all = await transact((cups) => {
    const cup = cups.find((c) => c.id === id);
    if (!cup) throw Error("Tournament unavailable.");
    return transition(cup, action);
  });
  return all.find((c) => c.id === id)!;
}
export function useCups() {
  const [cups, set] = useState<Cup[]>([]),
    [error, fail] = useState("");
  useEffect(() => {
    let alive = true;
    function refresh() {
      transact()
        .then((all) => {
          if (alive) {
            set(all);
            fail("");
          }
        })
        .catch(() => {
          if (alive)
            fail("Tournament storage unavailable. Check browser storage.");
        });
    }
    refresh();
    channel?.addEventListener("message", refresh);
    window.addEventListener(changed, refresh);
    const poll = setInterval(refresh, channel ? 30000 : 3000);
    return () => {
      alive = false;
      clearInterval(poll);
      channel?.removeEventListener("message", refresh);
      window.removeEventListener(changed, refresh);
    };
  }, []);
  return { cups, cup: current(cups), error };
}
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
