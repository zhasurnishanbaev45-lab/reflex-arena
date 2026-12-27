import { nickname, playerKey, type Result } from "./scoring";
const key = "reflex-training-1";
type Entry = {
  id: string;
  name: string;
  levels: number[];
  time: number;
  score: number;
};
export function trainingHistory(name: string) {
  return read().filter((x) => playerKey(x.name) === playerKey(name));
}
function read(): Entry[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "[]");
    const seen = new Set<string>();
    return Array.isArray(data)
      ? data.slice(-100).filter((x) => {
          if (
            !x ||
            typeof x.name !== "string" ||
            !nickname(x.name) ||
            typeof x.id !== "string" ||
            seen.has(x.id) ||
            !Number.isSafeInteger(x.time) ||
            !Number.isInteger(x.score) ||
            x.score < 0 ||
            x.score > 3000 ||
            !Array.isArray(x.levels) ||
            x.levels.length !== 4 ||
            !x.levels.every(
              (l: number) => Number.isInteger(l) && l >= 0 && l <= 4,
            )
          )
            return false;
          seen.add(x.id);
          return true;
        })
      : [];
  } catch {
    return [];
  }
}
export function saveTraining(r: Result) {
  if (!r.training || !r.practice || !r.complete) return false;
  try {
    const rows = read().filter((x) => x.id !== r.id);
    localStorage.setItem(
      key,
      JSON.stringify(
        [
          ...rows,
          {
            id: r.id,
            name: r.name,
            time: r.time,
            levels: r.training,
            score: r.total,
          },
        ].slice(-100),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
