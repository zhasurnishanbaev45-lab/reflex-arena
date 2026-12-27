import { version } from "./scoring";
export type Heat = {
  event: string;
  date: string;
  controls: string;
  heat: string;
  rotation: number;
};
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export function competition(p: Heat) {
  const base = [p.event, p.date || today(), p.controls, version].join(" · ");
  return p.heat || p.rotation
    ? base +
        " · " +
        (p.heat ? "Heat " + p.heat : "Open") +
        " · S" +
        (p.rotation + 1)
    : base;
}
export function parseHeat(id: string): Heat | undefined {
  // Reuse archived settings without reactivating their ranked rules.
  id = id.replace(/ · v1(?=$| · (?:Heat [^·]+|Open) · S\d+$)/, " · " + version);
  const parts = id.split(" · ");
  const rotated = parts.at(-1) !== version;
  const rotation = rotated ? Number(parts.pop()?.slice(1)) - 1 : 0;
  const label = rotated ? parts.pop() : "";
  const heat = label?.startsWith("Heat ") ? label.slice(5) : "";
  if (
    parts.pop() !== version ||
    !Number.isSafeInteger(rotation) ||
    rotation < 0
  )
    return;
  const controls = parts.pop()!,
    date = parts.pop()!,
    event = parts.join(" · ");
  if (
    !event ||
    !["Mouse", "Touch", "Mouse + keys"].includes(controls) ||
    !/^\d{4}-\d\d-\d\d$/.test(date)
  )
    return;
  const config = { event, date, controls, heat, rotation };
  if (competition(config) === id) return config;
}
