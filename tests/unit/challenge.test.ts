import { it, expect } from "vitest";
import jsQR from "jsqr";
import {
  decode,
  encode,
  challengeLink,
  checksum,
  matrix,
} from "../../src/challenge";
import { Engine } from "../../src/game/engine";
import { leadChanges } from "../../src/rival";
const source = {
  version: "v2",
  name: "Луна",
  seed: "heat",
  points: [30, 30, 30],
  total: 90,
  timeline: Array.from({ length: 90 }, (_, i) => i + 1),
};
const token = encode(source, "Mouse");
it("round trips a compact ghost and reproduces its seeded board", () => {
  const c = decode(token);
  expect(c.timeline).toEqual(source.timeline);
  expect(c.name).toBe(source.name);
  const a = new Engine(source.seed, 0),
    b = new Engine(c.seed, 0);
  for (const t of [3100, 33000, 36000, 66000, 70000]) {
    a.tick(t);
    b.tick(t);
    expect(a.targets).toEqual(b.targets);
  }
  expect(leadChanges([2, 2, 1, 7], c)).toBe(2);
});
it("rejects unsupported rules, invalid scores, malformed tokens and corruption", () => {
  for (const bad of [
    token.slice(0, -1),
    token + "!",
    token.replace("RA1", "RA2"),
    "x".repeat(1601),
    "RA1.bad",
  ])
    expect(() => decode(bad)).toThrow();
  for (const fields of [
    { version: "v1" },
    { name: "<script>" },
    { total: 91 },
    { points: [0, 0, 90] },
    { timeline: Array(90).fill(0) },
  ])
    expect(() => encode({ ...source, ...fields }, "Mouse")).toThrow();
  const body = token
    .split(".")
    .slice(0, 3)
    .join(".")
    .replace(/.{180}$/, "_".repeat(180));
  expect(() => decode(body + "." + checksum(body))).toThrow();
});
it("decodes the offline QR as the exact deployed URL and suppresses loopback links", () => {
  for (const origin of [
    "http://localhost:4173",
    "https://localhost",
    "https://127.0.0.1",
    "http://192.168.0.1",
  ])
    expect(challengeLink(token, origin)).toBe("");
  const link = challengeLink(token, "https://arena.example");
  const code = matrix(link)!,
    n = code.getModuleCount(),
    side = 5 * (n + 8),
    pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let y = 0; y < n * 5; y++)
    for (let x = 0; x < n * 5; x++)
      if (code.isDark(Math.floor(y / 5), Math.floor(x / 5))) {
        const i = 4 * ((y + 20) * side + x + 20);
        pixels.fill(0, i, i + 3);
      }
  expect(jsQR(pixels, side, side)?.data).toBe(link);
  expect(matrix("x".repeat(601))).toBeUndefined();
});
