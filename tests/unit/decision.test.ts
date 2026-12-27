import { expect, it } from "vitest";
import { Engine } from "../../src/game/engine";

function storm(kind: number, ok = true) {
  const e = new Engine("geometry", 0);
  for (const t of [33000, 36000, 66000, 70000]) e.tick(t);
  e.rule = ok ? kind : (kind + 1) % 3;
  e.targets = [{ x: 300, y: 240, kind, ok, index: 4 }];
  return e;
}

const shapes = [
  {
    name: "circle",
    kind: 0,
    inside: [
      [0, 0],
      [49, 0],
      [0, -52],
    ],
    outside: [
      [53, 0],
      [38, 38],
    ],
  },
  {
    name: "triangle",
    kind: 1,
    inside: [
      [0, 0],
      [0, -53],
      [-48, 39],
      [48, 39],
      [24, -7],
      [0, 42],
      [-27, -7],
      [0, -59],
    ],
    outside: [
      [0, -60],
      [28, -7],
      [-28, -7],
      [0, 43],
      [45, -20],
    ],
  },
  {
    name: "square",
    kind: 2,
    inside: [
      [0, 0],
      [43, 0],
      [42, 42],
      [-43, 43],
      [43, -43],
      [-46, -46],
    ],
    outside: [
      [47, 0],
      [0, -47],
      [-47, 5],
    ],
  },
];
for (const { name, kind, inside, outside } of shapes) {
  it(name + " accepts center, edges and vertices including the outline", () => {
    for (const [x, y] of inside) {
      const e = storm(kind);
      expect(e.hit(300 + x, 240 + y, 70000), String([x, y])).toBe(true);
      expect(e.s.hits).toBe(1);
      expect(e.targets).toHaveLength(0);
    }
  });
  it(name + " rejects empty space without consuming the shape", () => {
    for (const [x, y] of outside) {
      const e = storm(kind);
      expect(e.hit(300 + x, 240 + y, 70000), String([x, y])).toBe(false);
      expect(e.s.errors).toBe(1);
      expect(e.hit(300, 240, 70000)).toBe(true);
    }
  });
  it(name + " distractor is consumed and penalized on its visible edge", () => {
    const e = storm(kind, false);
    const [x, y] = inside.at(-1)!;
    expect(e.hit(300 + x, 240 + y, 70000)).toBe(false);
    expect(e.targets).toHaveLength(0);
    expect(e.s.errors).toBe(1);
    expect(e.s.hits).toBe(0);
  });
}
