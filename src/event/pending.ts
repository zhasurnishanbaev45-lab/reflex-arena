import { apply } from "./store";
import type { Result } from "../scoring";
const key = (id: string) => "arena-pending-" + id;
export function pending(id: string): Result | undefined {
  try {
    return JSON.parse(localStorage.getItem(key(id)) || "null");
  } catch {
    return;
  }
}
export async function commitResult(cup: string, result: Result) {
  try {
    localStorage.setItem(key(result.id), JSON.stringify(result));
  } catch {
    /* Keep memory copy while attempting IndexedDB. */
  }
  await apply(cup, { type: "finish", result });
  try {
    localStorage.removeItem(key(result.id));
  } catch {
    /* committed ID remains authoritative */
  }
}
