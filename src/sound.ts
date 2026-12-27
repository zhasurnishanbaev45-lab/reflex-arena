import type { Engine } from "./game/engine";

export const recordings = {
  hit: "hit.wav",
  miss: "miss.wav",
  countdown: "countdown.wav",
  start: "start.wav",
  round: "round.wav",
  streak: "streak.wav",
  victory: "victory.wav",
  menu: "menu.mp3",
} as const;
type Clip = keyof typeof recordings;
type Effect = Exclude<Clip, "menu">;
type Levels = { master?: number; volume: number; music: number; mute: boolean };

export function victory(total: number, ghost?: number, previous?: number) {
  return (ghost !== undefined && total > ghost) || total > (previous ?? 0);
}

// One instance per run. Pausing, resuming and skipped frames must not replay cues.
export class RunCues {
  private last = "";
  private round = 0;
  constructor(private play: (name: Effect) => void) {}
  sync(e: Pick<Engine, "phase" | "round" | "left">) {
    if (e.phase === "pause" || e.phase === "results" || e.phase === "reset")
      return;
    const active = e.phase === "play";
    const key = e.round + "/" + (active ? "play" : e.left);
    if (this.last === key) return;
    this.last = key;
    if (e.round !== this.round) {
      this.round = e.round;
      if (!active) this.play("round");
    }
    if (active) this.play("start");
    else if (e.left > 0) this.play("countdown");
  }
  input(ok: boolean, before: number, after: number) {
    this.play(ok ? "hit" : "miss");
    if (ok && after !== before && after > 0 && after % 5 === 0)
      this.play("streak");
  }
}

function mixer() {
  const context = new AudioContext({ latencyHint: "interactive" });
  const master = context.createGain(),
    effects = context.createGain(),
    music = context.createGain();
  music.gain.value = 0;
  effects.connect(master);
  music.connect(master);
  master.connect(context.destination);
  return { context, master, effects, music };
}

export class Sound {
  private bus?: ReturnType<typeof mixer>;
  private buffers = new Map<Clip, AudioBuffer>();
  private voices = new Set<AudioBufferSourceNode>();
  private loop?: AudioBufferSourceNode;
  private levels: Levels = { mute: true, volume: 0, music: 0 };
  private menu = false;

  // Called from a player gesture. Loading never delays the game clock.
  unlock = () => {
    try {
      if (!this.bus) {
        this.bus = mixer();
        this.configure(this.levels, this.menu);
        for (const clip of Object.keys(recordings) as Clip[])
          void this.load(clip, this.bus.context);
      }
      const ctx = this.bus.context;
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  };

  private async load(clip: Clip, ctx: AudioContext) {
    try {
      const response = await fetch(
        import.meta.env.BASE_URL + "audio/" + recordings[clip],
      );
      if (!response.ok) return;
      this.buffers.set(
        clip,
        await ctx.decodeAudioData(await response.arrayBuffer()),
      );
      if (clip === "menu") this.syncMusic();
    } catch {
      /* A missing recording silences only its own cue. */
    }
  }

  configure(levels: Levels, menu: boolean) {
    this.levels = levels;
    this.menu = menu;
    if (!this.bus) return;
    const { master, effects } = this.bus;
    master.gain.value = levels.mute ? 0 : (levels.master ?? 100) / 100;
    // Eight simultaneous WAVs at the supplied peak (<0.45) stay below full scale.
    effects.gain.value = levels.volume / 400;
    if (levels.mute || levels.master === 0 || !levels.volume)
      this.stopEffects();
    this.syncMusic();
  }

  private syncMusic() {
    const buffer = this.buffers.get("menu");
    if (!this.bus || !buffer) return;
    const { context, music } = this.bus;
    const now = context.currentTime;
    const enabled =
      this.menu &&
      this.levels.master !== 0 &&
      !this.levels.mute &&
      this.levels.music > 0;
    if (!enabled && !this.loop) return;
    const gain = music.gain;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(current, now);
    if (!enabled) {
      const end = now + (this.levels.mute ? 0 : 0.12);
      gain.linearRampToValueAtTime(0, end);
      this.loop!.stop(end);
      this.loop = undefined;
      return;
    }
    if (!this.loop) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(music);
      source.start();
      this.loop = source;
    }
    gain.linearRampToValueAtTime(this.levels.music / 200, now + 0.25);
  }

  play = (clip: Effect) => {
    const buffer = this.buffers.get(clip);
    if (
      !this.bus ||
      !buffer ||
      this.levels.mute ||
      this.levels.master === 0 ||
      !this.levels.volume ||
      this.bus.context.state !== "running"
    )
      return;
    const { context, effects } = this.bus;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(effects);
    if (this.voices.size >= 8) {
      const oldest = this.voices.values().next().value!;
      oldest.stop();
      this.voices.delete(oldest);
    }
    this.voices.add(source);
    source.onended = () => this.voices.delete(source);
    source.start();
  };

  stopEffects() {
    for (const source of this.voices) source.stop();
    this.voices.clear();
  }
}
export const sound = new Sound();
