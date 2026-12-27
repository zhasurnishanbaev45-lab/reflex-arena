import qr from "qrcode-generator";
import { inputs, seedFor, type Cup } from "./event/model";
import type { Rival } from "./rival";
import { nickname, version, sum, type Result } from "./scoring";
export type Challenge = Rival & {
  scoringVersion: "v2" | "v3";
  seed: string;
  controls: string;
  points: number[];
  total: number;
};
const limit = 1600;
const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const corrupt = "Invalid or damaged challenge. Ask for another export.";
function check(ok: unknown, message = corrupt): asserts ok {
  if (!ok) throw Error(message);
}
// FNV-1a detects copying errors. Anyone can recalculate it.
export function checksum(s: string) {
  let value = 2166136261;
  for (let i = 0; i < s.length; i++)
    value = Math.imul(value ^ s.charCodeAt(i), 16777619);
  return (value >>> 0).toString(16).padStart(8, "0");
}
export function encode(
  r: Pick<
    Result,
    "version" | "name" | "seed" | "points" | "timeline" | "total"
  >,
  controls: string,
  cup?: Cup,
) {
  if (r.seed.startsWith("arena/")) {
    check(cup && released(cup, r.seed), "Tournament schedule locked.");
  }
  const header = JSON.stringify([
    r.version,
    r.seed,
    r.name,
    controls,
    r.points,
    r.total,
  ]);
  const meta = btoa(String.fromCharCode(...new TextEncoder().encode(header)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const samples = r.timeline
    ?.map((n) => alphabet[n >> 6] + alphabet[n & 63])
    .join("");
  const body = "RA1." + meta + "." + samples;
  const token = body + "." + checksum(body);
  decode(token);
  return token;
}
export function decode(token: string): Challenge {
  check(
    typeof token === "string" && token.length <= limit,
    "Challenge too large or missing.",
  );
  const [format, meta, samples, crc, ...extra] = token.split(".");
  check(format === "RA1", "Unsupported challenge format.");
  check(
    !extra.length &&
      /^[\w-]+$/.test(meta) &&
      /^[\w-]{180}$/.test(samples) &&
      checksum([format, meta, samples].join(".")) === crc,
  );
  let data;
  try {
    data = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from(
          atob(meta.replaceAll("-", "+").replaceAll("_", "/")),
          (ch) => ch.charCodeAt(0),
        ),
      ),
    );
  } catch {
    throw Error(corrupt);
  }
  check(Array.isArray(data) && data.length === 6);
  const [rules, seed, name, controls, points, total] = data;
  check(
    rules === version || rules === "v3",
    "This challenge uses incompatible rules.",
  );
  check(
    typeof name === "string" &&
      nickname(name) &&
      name.trim() === name &&
      typeof seed === "string" &&
      seed.length > 0 &&
      seed.length <= 256 &&
      !/[\r\n]/.test(seed) &&
      [...inputs, "Any"].includes(controls),
  );
  check(
    Array.isArray(points) &&
      points.length === 3 &&
      points.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000) &&
      sum(points) === total,
  );
  const timeline = Array.from(
    { length: 90 },
    (_, i) =>
      alphabet.indexOf(samples[i * 2]) * 64 +
      alphabet.indexOf(samples[i * 2 + 1]),
  );
  let base = 0;
  for (const [i, score] of points.entries()) {
    check(
      timeline
        .slice(30 * i, 30 * i + 30)
        .every((n) => n >= base && n <= base + 1000),
    );
    base += score;
    check(timeline[30 * i + 29] === base);
  }
  return {
    scoringVersion: rules,
    id: crc,
    name,
    controls,
    points,
    total,
    timeline,
    seed,
  };
}
export function challengeLink(token: string, origin = location.origin) {
  const url = new URL(origin);
  if (
    url.protocol !== "https:" ||
    !url.hostname.includes(".") ||
    /(^|\.)(localhost|local|internal)\.?$|^\d+\.\d+\.\d+\.\d+$/.test(
      url.hostname,
    )
  )
    return "";
  return url.origin + import.meta.env.BASE_URL + "#race=" + token;
}
export function matrix(link: string) {
  if (!link || link.length > 600) return;
  const code = qr(0, "M");
  code.addData(link, "Byte");
  code.make();
  return code;
}
export function drawCode(
  ctx: CanvasRenderingContext2D,
  link: string,
  x: number,
  y: number,
  width: number,
) {
  const code = matrix(link);
  if (!code) return;
  const size = code.getModuleCount(),
    unit = Math.floor(width / (size + 8)),
    pad = Math.floor((width - unit * size) / 2);
  ctx.fillStyle = "white";
  ctx.fillRect(x, y, width, width);
  ctx.fillStyle = "#061225";
  for (let row = 0; row < size; row++)
    for (let col = 0; col < size; col++)
      if (code.isDark(row, col))
        ctx.fillRect(x + pad + col * unit, y + pad + row * unit, unit, unit);
}

export function released(c: Cup, seed: string) {
  return (
    [seedFor(c, true), seedFor(c, false)].includes(seed) &&
    (["Completed", "Archived"].includes(c.stage) ||
      (seed === seedFor(c, false) &&
        ["Qualification closed", "Final"].includes(c.stage)))
  );
}
