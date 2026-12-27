import { inputs } from "../event/model";
import { today } from "../heats";
import { type Result, rank, valid } from "../scoring";
export { competition, today } from "../heats";
export const defaults = {
  scoringVersion: "v3" as "v2" | "v3",
  event: "Daily Arena",
  heat: "",
  rotation: 0,
  catalog: [] as string[],
  controls: window.matchMedia("(pointer: coarse)").matches ? "Touch" : "Mouse",
  date: "",
  practice: true,
  countdown: 3,
  timeout: 60,
  shake: false,
  master: 100,
  volume: 40,
  music: 15,
  mute: false,
  contrast: false,
  reduced: false,
  pin: "",
};
export function preferences(): typeof defaults {
  try {
    const saved = JSON.parse(localStorage.getItem("settings") || "{}");
    const next = { ...defaults };
    if (
      saved.scoringVersion === "v2" ||
      (!saved.scoringVersion && saved.controls)
    )
      next.scoringVersion = "v2";
    for (const key of [
      "shake",
      "mute",
      "practice",
      "reduced",
      "contrast",
    ] as const)
      if (typeof saved[key] === "boolean") next[key] = saved[key];
    for (const key of ["pin", "event", "date", "heat"] as const)
      if (typeof saved[key] === "string") next[key] = saved[key];
    if (inputs.includes(saved.controls)) next.controls = saved.controls;
    if (saved.volume === 0) next.music = 0;
    for (const [key, min, max] of [
      ["countdown", 1, 10],
      ["timeout", 15, 600],
      ["volume", 0, 100],
      ["master", 0, 100],
      ["music", 0, 100],
      ["rotation", 0, Number.MAX_SAFE_INTEGER],
    ] as const)
      if (
        Number.isSafeInteger(saved[key]) &&
        saved[key] >= min &&
        saved[key] <= max
      )
        next[key] = saved[key];
    if (Array.isArray(saved.catalog))
      next.catalog = saved.catalog.filter(
        (id: unknown) => typeof id === "string",
      );
    return next;
  } catch {
    return defaults;
  }
}
let database: Promise<IDBDatabase> | undefined;
function db() {
  return (database ??= new Promise((resolve, reject) => {
    const r = indexedDB.open("reflex-arena", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("runs", { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  }));
}
const channel =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel("reflex")
    : null;
export function watch(refresh: () => void) {
  channel?.addEventListener("message", refresh);
  const changed = (e: StorageEvent) => {
    if (!e.key || e.key === "refresh" || e.key === "settings") refresh();
  };
  window.addEventListener("storage", changed);
  const id = window.setInterval(refresh, 15000);
  return () => {
    clearInterval(id);
    channel?.removeEventListener("message", refresh);
    window.removeEventListener("storage", changed);
  };
}
export async function records(
  action: "read" | "add" | "delete" | "clear" = "read",
  rows: Result[] = [],
) {
  if (action === "add" && !rows.every(valid)) throw Error("Invalid result");
  const d = await db();
  return new Promise<Result[]>((resolve, reject) => {
    const tx = d.transaction(
      "runs",
      action === "read" ? "readonly" : "readwrite",
    );
    const s = tx.objectStore("runs");
    tx.onabort = () => reject(tx.error);
    if (action === "add") {
      for (const r of rows) {
        const req = s.add(r);
        req.onerror = (event) => {
          if (req.error?.name === "ConstraintError") event.preventDefault();
        };
      }
    }
    if (action === "delete") for (const r of rows) s.delete(r.id);
    if (action === "clear") s.clear();
    const all = s.getAll();
    tx.oncomplete = () => {
      if (action !== "read") {
        channel?.postMessage("updated");
        try {
          localStorage.setItem("refresh", String(Date.now()));
        } catch {
          /* polling fallback */
        }
      }
      resolve(all.result.filter(valid).sort(rank));
    };
  });
}
export function backup(rows: Result[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
  );
  a.download = "reflex-" + today() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
