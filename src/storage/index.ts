import { today } from "../heats";
import { type Result, rank, valid } from "../scoring";
export { competition, today } from "../heats";
export const defaults = {
  event: "Daily Arena",
  heat: "",
  rotation: 0,
  catalog: [] as string[],
  controls: window.matchMedia("(pointer: coarse)").matches ? "Touch" : "Mouse",
  date: "",
  practice: true,
  countdown: 3,
  timeout: 60,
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
    return {
      ...defaults,
      music: saved.volume === 0 ? 0 : defaults.music,
      ...saved,
    };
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
  window.addEventListener("storage", refresh);
  const id = window.setInterval(refresh, 15000);
  return () => {
    clearInterval(id);
    channel?.removeEventListener("message", refresh);
    window.removeEventListener("storage", refresh);
  };
}
export async function records(
  action: "read" | "add" | "delete" | "clear" = "read",
  rows: Result[] = [],
) {
  const d = await db();
  return new Promise<Result[]>((resolve, reject) => {
    const tx = d.transaction(
      "runs",
      action === "read" ? "readonly" : "readwrite",
    );
    const s = tx.objectStore("runs");
    tx.onabort = () => reject(tx.error);
    if (action === "add") {
      if (!rows.every(valid)) {
        reject(new Error("Invalid result"));
        return;
      }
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
