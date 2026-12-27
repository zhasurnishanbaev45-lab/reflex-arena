import { expect, it } from "vitest";
import { Engine } from "../../src/game/engine";
import { RunCues, victory } from "../../src/sound";

it("plays once per visible digit, transition and round start", () => {
  const clips: string[] = [];
  const cues = new RunCues((name) => clips.push(name)),
    e = new Engine("audio", 0);
  for (let t = 0; t <= 99000; t += 100) {
    e.tick(t);
    cues.sync(e);
    cues.sync(e);
  }
  const round = ["countdown", "countdown", "countdown", "start"];
  expect(clips).toEqual([...round, "round", ...round, "round", ...round]);
});

it("never catches up skipped digits or repeats cues after pause and reset", () => {
  const clips: string[] = [];
  const cues = new RunCues((name) => clips.push(name)),
    e = new Engine("audio", 0, 10);
  cues.sync(e);
  e.pause(50);
  cues.sync(e);
  e.resume(500);
  cues.sync(e);
  e.tick(10000);
  cues.sync(e);
  e.tick(11000);
  cues.sync(e);
  e.reset();
  cues.sync(e);
  expect(clips).toEqual(["countdown", "countdown", "start"]);
});

it("rewards only newly reached multiples of five, including after a miss", () => {
  const clips: string[] = [];
  const cues = new RunCues((name) => clips.push(name));
  cues.input(true, 3, 4);
  cues.input(true, 4, 5);
  cues.input(true, 5, 5);
  cues.input(true, 9, 10);
  cues.input(false, 10, 0);
  cues.input(true, 4, 5);
  expect(clips).toEqual([
    "hit",
    "hit",
    "streak",
    "hit",
    "hit",
    "streak",
    "miss",
    "hit",
    "streak",
  ]);
});

it("requires a strict Ghost Rival win or a positive new competition record", () => {
  expect(victory(0)).toBe(false);
  expect(victory(1)).toBe(true);
  expect(victory(11, 10, 20)).toBe(true);
  expect(victory(10, 10, 10)).toBe(false);
  expect(victory(9, 10, 20)).toBe(false);
  expect(victory(11, undefined, 10)).toBe(true);
});
