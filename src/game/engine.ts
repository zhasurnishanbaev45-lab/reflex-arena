import { scoreV3, type Input, type Rules } from "../scoring/v3";
import { adjust } from "./training";
import { decisionHit } from "./geometry";
import { empty, random, score, sum } from "../scoring";
export type Phase =
  "countdown" | "play" | "transition" | "pause" | "results" | "reset";
export type Target = {
  x: number;
  y: number;
  kind: number;
  ok: boolean;
  index: number;
};
export const rules = ["circles", "triangles", "squares"];
export class Engine {
  phase: Phase = "countdown";
  round = 0;
  timeline: number[] = [];
  impact = { x: 0, y: 0, id: 0 };
  get seconds() {
    return this.timeline.length;
  }
  get remaining() {
    return this.targets.filter((t) => t.ok).length;
  }
  get stage() {
    return Math.floor(this.slot / 12) + 1;
  }
  events: Input[] = [];
  levels: number[] = [];
  private startHits = 0;
  private startErrors = 0;
  get ring() {
    return this.levels.length ? [58, 55, 48, 41, 34][this.levels.at(-1)!] : 55;
  }
  stats: import("../scoring").Stats[] = [empty(), empty(), empty()];
  targets: Target[] = [];
  sequence: number[] = [];
  step = 0;
  flash = -1;
  feedback = 0;
  feedbackUntil = 0;
  earlyUntil = 0;
  start: number;
  now: number;
  slot = -1;
  rule = -1;
  opened = 0;
  ready = 0;
  next = 0;
  hint = "";
  private previous: Phase = "play";
  private rng: () => number;
  constructor(
    public seed: string,
    now: number,
    countdown = 3,
    public scoringVersion: Rules = "v2",
    training = false,
  ) {
    if (training) this.levels = [1];
    this.start = now + countdown * 1000;
    this.now = now;
    this.rng = random(seed);
  }
  get s() {
    return this.stats[this.round];
  }
  get points() {
    return this.stats.map((s, i) =>
      this.scoringVersion === "v3" ? scoreV3(i, s) : score(i, s),
    );
  }
  get elapsed() {
    return this.scoringVersion === "v3"
      ? Math.floor(this.now - this.start)
      : this.now - this.start;
  }
  get left() {
    return Math.ceil(
      ((this.phase === "play" ? 30000 : 0) - this.elapsed) / 1000,
    );
  }
  pause(now: number) {
    this.tick(now);
    if (["play", "countdown", "transition"].includes(this.phase)) {
      this.previous = this.phase;
      this.phase = "pause";
    }
  }
  resume(now: number) {
    if (this.phase === "pause") {
      this.start += now - this.now;
      this.now = now;
      this.phase = this.previous;
    }
  }
  reset() {
    this.phase = "reset";
    this.targets = [];
  }
  private close() {
    if (this.round !== 1) {
      const missed = this.targets.filter((t) => t.ok).length;
      this.s.miss += missed;
      if (missed) this.s.streak = 0;
    }
    this.targets = [];
  }
  private wave(slot: number) {
    this.close();
    if (this.levels.length && this.round === 0 && slot && slot % 9 === 0) {
      const times = this.s.times.slice(this.startHits);
      this.levels.push(
        adjust(
          this.levels.at(-1)!,
          times,
          9 - times.length,
          this.s.errors - this.startErrors,
        ),
      );
      this.startHits = this.s.hits;
      this.startErrors = this.s.errors;
    }
    this.slot = slot;
    this.rng = random(this.seed + "|" + this.round + "|" + slot);
    if (this.round === 0) {
      this.opened =
        slot < 12
          ? slot * 930
          : slot < 24
            ? 11160 + (slot - 12) * 830
            : 21120 + (slot - 24) * 740;
      this.ready = this.opened;
      this.hint =
        this.levels.length > 1
          ? "Hit the rings · Radius " + this.ring
          : "Hit the rings · Avoid ×";
      const x = 60 + this.rng() * 480,
        y = 60 + this.rng() * 360;
      this.targets.push({ x, y, ok: true, kind: 0, index: 0 });
      if (this.rng() < 0.22 + slot * 0.011)
        this.targets.push({
          x: x < 300 ? 390 + this.rng() * 150 : 60 + this.rng() * 150,
          y: 60 + this.rng() * 360,
          ok: false,
          kind: 3,
          index: 1,
        });
    } else {
      this.opened = slot * 2000;
      const group = Math.floor(slot / 5);
      this.rule = (Math.floor(random(this.seed + "rule")() * 3) + group) % 3;
      this.ready = this.opened + (slot % 5 === 0 ? 650 : 0);
      if (slot % 5 === 0) this.s.switches.push(0);
      const cells = Array.from({ length: 9 }, (_, i) => i);
      for (let i = 0; i < 7 + group; i++) {
        const index = cells.splice(Math.floor(this.rng() * cells.length), 1)[0];
        this.targets.push({
          x: 140 + (index % 3) * 160,
          y: 88 + Math.floor(index / 3) * 152,
          kind:
            i < 3
              ? this.rule
              : (this.rule + 1 + Math.floor(this.rng() * 2)) % 3,
          ok: i < 3,
          index,
        });
      }
    }
  }
  private pattern() {
    this.sequence = [];
    for (let i = 0; i < Math.min(7, 3 + this.s.hits); i++) {
      let v = Math.floor(this.rng() * 9);
      if (v === this.sequence.at(-1)) v = (v + 1) % 9;
      this.sequence.push(v);
    }
    this.targets = Array.from({ length: 9 }, (_, index) => ({
      index,
      x: 150 + (index % 3) * 150,
      y: 90 + Math.floor(index / 3) * 150,
      kind: 4,
      ok: true,
    }));
    this.opened = this.scoringVersion === "v3" ? this.next : this.elapsed;
    this.ready = this.opened + this.sequence.length * 560;
    this.step = 0;
    this.next = Infinity;
  }
  private advanceWaves(t: number) {
    const slot =
      this.round === 2
        ? Math.floor(t / 2000)
        : t < 11160
          ? Math.floor(t / 930)
          : t < 21120
            ? 12 + Math.floor((t - 11160) / 830)
            : 24 + Math.floor((t - 21120) / 740);
    while (this.slot < slot) this.wave(this.slot + 1);
  }
  // Resolve every crossed deadline before accepting input. This also handles
  // skipped frames without assigning a later hit to an earlier second.
  private sample() {
    while (this.seconds < (this.round + 1) * 30) {
      const boundary = ((this.seconds % 30) + 1) * 1000;
      if (this.elapsed < boundary) break;
      if (this.round !== 1) this.advanceWaves(Math.min(29999, boundary));
      if (boundary === 30000) this.close();
      this.timeline.push(sum(this.points));
    }
  }
  tick(now: number) {
    if (
      ["pause", "reset", "results"].includes(this.phase) ||
      !Number.isFinite(now) ||
      now < this.now
    )
      return;
    this.now = now;
    if (this.elapsed < 0) return;
    if (this.phase !== "play") {
      this.phase = "play";
      this.slot = -1;
      this.rng = random(this.seed + "memory");
    }
    this.sample();
    if (this.elapsed >= 30000) {
      this.flash = -1;
      this.feedback = 0;
      this.feedbackUntil = 0;
      this.earlyUntil = 0;
      if (this.round === 2) this.phase = "results";
      else {
        this.round++;
        this.phase = "transition";
        this.start = now + 3000;
        this.ready = 0;
        this.next = 0;
      }
      return;
    }

    const t = Math.min(29999, this.elapsed);
    if (this.round === 1) {
      if (t >= this.next) this.pattern();
      const dt = t - this.opened;
      this.flash =
        t < this.ready && dt % 560 < 435
          ? this.sequence[Math.floor(dt / 560)]
          : -1;
      this.hint =
        this.next !== Infinity
          ? this.feedback > 0
            ? "Correct!"
            : "Try again"
          : t < this.ready
            ? "Watch · " + this.sequence.length + " tiles"
            : "Repeat · " + this.step + " / " + this.sequence.length;
    } else {
      this.advanceWaves(t);
      if (this.round === 2)
        this.hint =
          (t < this.ready ? "New rule · " : "Select ") + rules[this.rule];
    }
  }
  hit(x: number, y: number, now: number, key?: number) {
    if (
      ![now, x, y].every(Number.isFinite) ||
      now < this.now ||
      x < 0 ||
      y < 0 ||
      x > 600 ||
      y > 480 ||
      (key !== undefined &&
        (!Number.isInteger(key) || key < 0 || key > 8 || this.round === 0))
    )
      return;
    this.tick(now);
    if (this.phase === "play" && this.scoringVersion === "v3") {
      if (this.events.length >= 4096) return;
      this.events.push([this.round, this.elapsed, x, y, key ?? -1]);
      if (
        this.elapsed < this.ready ||
        (this.round === 1 && this.next !== Infinity)
      ) {
        this.s.early = (this.s.early ?? 0) + 1;
        this.earlyUntil = Math.min(
          this.elapsed + 450,
          this.round === 1 && this.next !== Infinity ? this.next : this.ready,
        );
        this.s.streak = 0;
        return false;
      }
    }
    if (
      this.phase !== "play" ||
      this.elapsed < this.ready ||
      (this.elapsed < this.feedbackUntil &&
        this.round === 1 &&
        this.next !== Infinity)
    )
      return;
    const a = this.targets.find((t) =>
      key !== undefined
        ? t.index === key
        : this.round === 1
          ? Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) <= 68
          : this.round === 2
            ? decisionHit(t.kind, x - t.x, y - t.y)
            : Math.hypot(x - t.x, y - t.y) <= this.ring,
    );
    if (this.round === 1 && (!a || this.next !== Infinity)) return;
    const ok =
      this.round === 1 ? a!.index === this.sequence[this.step] : !!a?.ok;
    this.impact = {
      x: a?.x ?? (key === undefined ? x : 140 + (key % 3) * 160),
      y: a?.y ?? (key === undefined ? y : 88 + Math.floor(key / 3) * 152),
      id: this.impact.id + 1,
    };
    this.feedback = ok ? 1 : -1;
    this.feedbackUntil = this.elapsed + 190;
    if (this.round === 1) {
      if (ok && ++this.step < this.sequence.length) return true;
      this.next = this.elapsed + 500;
      this.s.times.push(this.elapsed - this.ready);
      if (ok) {
        this.s.tiles += this.step;
        this.s.longest = this.step;
      }
    } else if (a) this.targets.splice(this.targets.indexOf(a), 1);
    if (ok) {
      this.s.hits++;
      this.s.best = Math.max(this.s.best, ++this.s.streak);
      if (this.round !== 1) this.s.times.push(this.elapsed - this.ready);
      if (this.round === 2 && this.slot % 5 === 0)
        this.s.switches[this.s.switches.length - 1]++;
    } else {
      this.s.errors++;
      this.s.streak = 0;
    }
    return ok;
  }
}
