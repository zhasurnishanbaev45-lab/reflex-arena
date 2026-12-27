import { useState, useEffect } from "react";
import {
  change,
  express,
  restoreBattle,
  type Action,
  type Battle,
  type Finish,
} from "./model";
const key = "reflex-community-1";
const channel =
  typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(key);
let connection: Promise<IDBDatabase> | undefined;
function open() {
  return (connection ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(key, 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("events", { keyPath: "id" });
    req.onerror = () => {
      connection = undefined;
      reject(req.error);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        connection = undefined;
      };
      db.onclose = () => {
        connection = undefined;
      };
      resolve(db);
    };
  }));
}
export const live = (all: Battle[]) =>
  all.find((b) => b.id !== "express" && b.state !== "Archived");
// Cache only identical serialized projections. Every changed record is replayed.
const verified = new Map<string, string>();
function read(value: Battle) {
  const data = JSON.stringify(value);
  if (verified.get(value.id) !== data) {
    restoreBattle(value);
    verified.set(value.id, data);
  }
  return value;
}
export async function transaction(edit?: (all: Battle[]) => Battle) {
  const db = await open();
  return new Promise<Battle[]>((resolve, reject) => {
    const tx = db.transaction("events", edit ? "readwrite" : "readonly");
    const store = tx.objectStore("events"),
      req = store.getAll();
    let all: Battle[];
    req.onsuccess = () => {
      try {
        all = req.result.map(read);
        if (edit) {
          const b = edit(all);
          store.put(b);
          all = [b, ...all.filter((x) => x.id !== b.id)];
        }
      } catch (e) {
        reject(e);
        tx.abort();
      }
    };
    tx.onabort = () => reject(tx.error ?? Error("Save failed"));
    tx.oncomplete = () => {
      resolve(all);
      if (edit) {
        window.dispatchEvent(new Event(key));
        channel?.postMessage(1);
      }
    };
  });
}
export function add(value: unknown) {
  const b = restoreBattle(value);
  return transaction((all) => {
    if (all.some((x) => x.id === b.id))
      throw Error("Already stored. Nothing replaced.");
    if (b.id !== "express" && live(all) && b.state !== "Archived")
      throw Error("Archive current battle first");
    if (b.seat && all.some((x) => x.seat)) throw Error("Station in use");
    return b;
  });
}
export async function apply(id: string, a: Action) {
  const all = await transaction((rows) => {
    if (a.type === "join" && rows.some((b) => b.seat))
      throw Error("Station in use");
    const b =
      rows.find((x) => x.id === id) ??
      (id === "express" ? express() : undefined);
    if (!b) throw Error("Battle unavailable");
    return change(b, a);
  });
  return all[0];
}
const pendingKey = (id: string) => key + "-" + id;
export function staged(id: string): Finish | undefined {
  try {
    const a = JSON.parse(localStorage.getItem(pendingKey(id)) || "null");
    if (a?.type === "finish" && a.id === id) return a;
  } catch {
    /* keep reservation */
  }
}
export async function save(id: string, a: Finish) {
  try {
    localStorage.setItem(pendingKey(a.id), JSON.stringify(a));
  } catch {
    /* still try database */
  }
  const b = await apply(id, a);
  try {
    localStorage.removeItem(pendingKey(a.id));
  } catch {
    /* committed journal is authoritative */
  }
  return b;
}
export function useBattles() {
  const [all, set] = useState<Battle[]>([]),
    [error, fail] = useState("");
  useEffect(() => {
    let alive = true,
      last = "";
    const refresh = () =>
      transaction()
        .then((rows) => {
          if (!alive) return;
          const data = JSON.stringify(rows);
          if (data !== last) {
            last = data;
            set(rows);
          }
          fail("");
        })
        .catch(() => {
          if (alive) {
            last = "";
            set([]);
            fail(
              "Cannot verify community storage. Preserve this profile and check backups.",
            );
          }
        });
    void refresh();
    const timer = setInterval(refresh, channel ? 10000 : 2000);
    channel?.addEventListener("message", refresh);
    window.addEventListener(key, refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      channel?.removeEventListener("message", refresh);
      window.removeEventListener(key, refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return {
    all,
    battle: live(all),
    solo: all.find((b) => b.id === "express") ?? express(),
    error,
  };
}
