import { stroke, radius, halfSide, triangle } from "./geometry";
import Phaser from "phaser";
import { Engine } from "./engine";
import { RunCues, sound } from "../sound";
export function mount(
  parent: HTMLElement,
  e: Engine,
  practice: boolean,
  controls: string,
  update: () => void,
  abort: () => void,
) {
  const cues = new RunCues(sound.play);
  cues.sync(e);
  let last = "",
    disposed = false,
    pressed = -1;
  function input(x: number, y: number, key?: number) {
    const before = e.s.streak;
    const ok = e.hit(x, y, performance.now(), key);
    if (ok !== undefined) {
      cues.sync(e);
      cues.input(ok, before, e.s.streak);
      pressed =
        e.round === 1
          ? (key ??
            e.targets.find(
              (t) => Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) <= 68,
            )?.index ??
            -1)
          : -1;
    }
  }
  function pointer(ev: PointerEvent) {
    if (
      !practice &&
      controls !== "Any" &&
      (controls === "Touch"
        ? ev.pointerType !== "touch"
        : ev.pointerType !== "mouse" ||
          (controls === "Mouse + keys" && e.round !== 0))
    )
      return;
    if (ev.button !== 0 || e.phase !== "play") return;
    const r = parent.getBoundingClientRect();
    input(
      ((ev.clientX - r.left) * 600) / r.width,
      ((ev.clientY - r.top) * 480) / r.height,
    );
  }
  function keys(ev: KeyboardEvent) {
    if (
      (practice || controls === "Any" || controls === "Mouse + keys") &&
      !ev.repeat &&
      /^[1-9]$/.test(ev.key) &&
      e.round !== 0
    )
      input(0, 0, +ev.key - 1);
  }
  function interrupt() {
    if (disposed || e.phase === "results") return;
    if (practice) {
      e.pause(performance.now());
      update();
    } else abort();
  }
  function hidden() {
    if (document.hidden) interrupt();
  }
  class Arena extends Phaser.Scene {
    g!: Phaser.GameObjects.Graphics;
    labels: Phaser.GameObjects.Text[] = [];
    create() {
      this.g = this.add.graphics();
      for (let i = 0; i < 9; i++)
        this.labels.push(
          this.add
            .text(0, 0, String(i + 1), { font: "bold 36px sans-serif" })
            .setOrigin(0.5),
        );
    }
    update() {
      if (disposed) return;
      e.tick(performance.now());
      const active = e.elapsed < e.feedbackUntil ? e.feedback : 0;
      const state = [
        e.phase,
        e.left,
        e.round,
        e.slot,
        e.hint,
        e.flash,
        e.targets.length,
        e.s.errors,
        e.s.early,
        e.elapsed < e.earlyUntil,
        e.s.hits,
        e.impact.id,
        active,
        pressed,
      ].join("/");
      if (state === last) return;
      last = state;
      cues.sync(e);
      update();
      const g = this.g.clear();
      this.labels.forEach((l) => l.setVisible(false));
      if (e.phase !== "play" || (e.elapsed < e.ready && e.round === 2)) return;
      for (const { x, y, kind, index } of e.targets) {
        const c = kind === 3 ? 0xff6478 : 0x56e2ff;
        g.fillStyle(c, 0.13).lineStyle(stroke, c);
        if (e.round === 1) {
          const lit = index === e.flash || (active && index === pressed);
          const color = active < 0 ? 0xff6478 : c;
          g.fillStyle(lit ? color : 0x112943)
            .fillRoundedRect(x - 67, y - 67, 134, 134, 14)
            .lineStyle(lit ? 7 : 2, lit ? 0xffffff : 0x5487ad)
            .strokeRoundedRect(x - 67, y - 67, 134, 134, 14);
          this.labels[index]
            .setPosition(x, y)
            .setColor(lit ? "#001525" : "#ffffff")
            .setVisible(true);
        } else {
          if (kind === 0) {
            const size = e.round ? radius : e.ring - 6;
            g.fillCircle(x, y, size).strokeCircle(x, y, size);
            if (!e.round)
              g.lineStyle(9, c, 0.12)
                .strokeCircle(x, y, e.ring)
                .fillStyle(c)
                .fillCircle(x, y, 16)
                .lineStyle(2, c)
                .strokeCircle(x, y, Math.min(31, e.ring - 10));
          }
          if (kind === 1) {
            const { top, base, halfWidth } = triangle;
            const vertices = [
              x,
              y + top,
              x - halfWidth,
              y + base,
              x + halfWidth,
              y + base,
            ] as const;
            g.fillTriangle(...vertices).strokeTriangle(...vertices);
          }
          if (kind === 2) {
            const bounds = [
              x - halfSide,
              y - halfSide,
              2 * halfSide,
              2 * halfSide,
            ] as const;
            g.fillRect(...bounds).strokeRect(...bounds);
          }
          if (kind === 3)
            g.lineStyle(12, c)
              .lineBetween(x - 32, y - 32, x + 32, y + 32)
              .lineBetween(x - 32, y + 32, x + 32, y - 32);
          if (e.round === 2)
            this.labels[index]
              .setPosition(x, y + 6)
              .setColor("#ffffff")
              .setFontSize(23)
              .setVisible(true);
        }
      }
    }
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    width: 600,
    height: 480,
    parent,
    transparent: true,
    scene: Arena,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { autoRound: true },
  });
  parent.addEventListener("pointerdown", pointer);
  window.addEventListener("keydown", keys);
  window.addEventListener("blur", interrupt);
  document.addEventListener("visibilitychange", hidden);
  return () => {
    disposed = true;
    sound.stopEffects();
    e.reset();
    parent.removeEventListener("pointerdown", pointer);
    window.removeEventListener("keydown", keys);
    window.removeEventListener("blur", interrupt);
    document.removeEventListener("visibilitychange", hidden);
    game.destroy(true);
  };
}
