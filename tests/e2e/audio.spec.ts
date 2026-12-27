import { expect, test, type Page } from "@playwright/test";
import { recordings } from "../../src/sound";

declare global {
  interface Window {
    clips: {
      decoded: string[];
      started: string[];
      stopped: string[];
      loops: string[];
    };
  }
}

// Observe the real decoder and sources without replacing playback.
async function observe(page: Page) {
  await page.addInitScript(() => {
    const log = (window.clips = {
      decoded: [] as string[],
      started: [] as string[],
      stopped: [] as string[],
      loops: [] as string[],
    });
    const files = new WeakMap<ArrayBuffer | AudioBuffer, string>();
    const read = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = async function () {
      const bytes = await read.call(this);
      files.set(bytes, this.url.split("/").pop()!);
      return bytes;
    };
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (bytes) {
      const buffer = await decode.call(this, bytes);
      const name = files.get(bytes)!;
      files.set(buffer, name);
      log.decoded.push(name);
      return buffer;
    };
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const name = files.get(this.buffer!)!;
      log.started.push(name);
      if (this.loop) log.loops.push(name);
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      log.stopped.push(files.get(this.buffer!)!);
      stop.apply(this, args);
    };
  });
}
async function ready(page: Page) {
  await expect
    .poll(() => page.evaluate(() => window.clips.decoded.slice().sort()))
    .toEqual(Object.values(recordings).sort());
}
async function begin(page: Page) {
  await page.getByRole("button", { name: "Start game" }).click();
  await page.getByLabel("Nickname").fill("AudioQA");
  await page.getByText("Continue").click();
  await page.getByText("Begin countdown").click();
  await expect(page.locator("canvas")).toBeVisible();
}

test("offline recordings decode after interaction, loop in menus and stop on mute and quit", async ({
  page,
  context,
}) => {
  await observe(page);
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Offline ready")).toBeVisible();
  expect(await page.evaluate(() => window.clips.decoded)).toEqual([]);
  await page.getByLabel("Settings").click();
  await ready(page);
  expect(await page.evaluate(() => window.clips.loops)).toEqual(["menu.mp3"]);
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  expect(await page.evaluate(() => window.clips.stopped)).toEqual(["menu.mp3"]);
  await page.getByRole("button", { name: "Unmute" }).click();
  await page.getByLabel("Music volume").press("Home");
  await expect(page.getByLabel("Effects volume")).toHaveValue("40");
  await page.getByLabel("Effects volume").press("End");
  await page.reload();
  await page.getByLabel("Settings").click();
  await ready(page);
  await expect(page.getByLabel("Music volume")).toHaveValue("0");
  await expect(page.getByLabel("Effects volume")).toHaveValue("100");
  expect(await page.evaluate(() => window.clips.started)).toEqual([]);
  await page.getByLabel("Music volume").press("End");
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await begin(page);
  await page.getByRole("button", { name: "Quit" }).click();
  const log = await page.evaluate(() => window.clips);
  expect(log.started).toEqual(["menu.mp3", "countdown.wav", "menu.mp3"]);
  expect(log.stopped).toEqual(["menu.mp3", "countdown.wav"]);
});

test("legacy levels persist, muted countdown stays silent and reset cancels effects", async ({
  page,
}) => {
  await observe(page);
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "settings",
      JSON.stringify({ volume: 23, mute: true }),
    ),
  );
  await page.reload();
  await page.getByLabel("Settings").click();
  await ready(page);
  await expect(page.getByLabel("Effects volume")).toHaveValue("23");
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await begin(page);
  expect(await page.evaluate(() => window.clips.started)).toEqual([]);
  await page.getByText("Quit").click();
  await page.getByLabel("Unmute").click();
  await begin(page);
  await page.evaluate(() =>
    window.dispatchEvent(new StorageEvent("storage", { key: "resetSession" })),
  );
  await expect(page.getByText("Start game")).toBeVisible();
  expect(await page.evaluate(() => window.clips.stopped)).toContain(
    "countdown.wav",
  );
});

test("admin and spectator never initialize player audio", async ({ page }) => {
  await observe(page);
  for (const path of ["/admin", "/leaderboard"]) {
    await page.goto(path);
    await expect(page.getByText("Offline ready")).toBeVisible();
    await page.keyboard.press("Shift");
    await page.locator("footer").click();
    expect(await page.evaluate(() => window.clips.decoded)).toEqual([]);
  }
});

test("unavailable Web Audio leaves gameplay operational", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "AudioContext", { value: undefined }),
  );
  await page.clock.install();
  await page.goto("/");
  await begin(page);
  await page.clock.fastForward(3300);
  await expect(page.getByText(/Hit the rings/)).toBeVisible();
  await page.getByText("Quit").click();
});

test("ranked rapid hits, streak, transitions and saved record use their recordings once", async ({
  page,
}) => {
  const { Engine } = await import("../../src/game/engine");
  const e = new Engine("Daily Arena · 2026-12-26 · Mouse + keys · v2", 0);
  await observe(page);
  const time = new Date("2026-12-26T06:00:00Z");
  await page.clock.install({ time });
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "settings",
      JSON.stringify({ controls: "Mouse + keys", date: "2026-12-26" }),
    ),
  );
  await page.reload();
  await page.getByLabel("Settings").click();
  await ready(page);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await begin(page);
  async function countdown() {
    for (const digit of ["3", "2", "1"]) {
      await expect(page.locator(".count")).toHaveText(digit);
      await page.clock.fastForward(1000);
    }
    await expect(page.locator(".overlay")).toHaveCount(0);
  }
  await countdown();
  await page.locator("canvas").click({ position: { x: 20, y: 8 } });
  await page.clock.fastForward(30000);
  await countdown();
  await page.clock.fastForward(30000);
  await countdown();
  await page.clock.fastForward(750);
  await expect(page.getByText(/^Select /)).toBeVisible();
  for (const t of [33000, 36000, 66000]) e.tick(t);
  for (let i = 0; i < 3; i++) {
    if (i) await page.clock.fastForward(2000);
    e.tick(70000 + i * 2000);
    for (const target of e.targets.filter((t) => t.ok))
      await page.keyboard.press(String(target.index + 1));
  }
  await page.clock.fastForward(30000);
  await expect(page.getByText(/Player Rank #1/)).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => window.clips.started.at(-1)))
    .toBe("victory.wav");
  const log = await page.evaluate(() => window.clips.started);
  const count = (file: string) => log.filter((x) => x === file).length;
  expect(count("start.wav")).toBe(3);
  expect(count("countdown.wav")).toBe(9);
  expect(count("round.wav")).toBe(2);
  expect(count("miss.wav")).toBe(1);
  expect(count("hit.wav")).toBe(9);
  expect(count("streak.wav")).toBe(1);
  expect(count("victory.wav")).toBe(1);
});

test("decoded menu endpoints are quiet and overlapping recordings retain headroom", async ({
  page,
}) => {
  await page.goto("/");
  const checks = await page.evaluate(async (files) => {
    const ctx = new OfflineAudioContext(2, 48000, 48000);
    const peaks = await Promise.all(
      files.map(async (file) => {
        const bytes = await (await fetch("/audio/" + file)).arrayBuffer();
        const buffer = await ctx.decodeAudioData(bytes);
        let peak = 0,
          jump = 0;
        for (let i = 0; i < buffer.numberOfChannels; i++) {
          const samples = buffer.getChannelData(i);
          jump = Math.max(
            jump,
            Math.abs(samples[0] - samples[samples.length - 1]),
          );
          for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
        }
        return { file, peak, jump };
      }),
    );
    return peaks;
  }, Object.values(recordings));
  for (const clip of checks) {
    expect(clip.peak).toBeGreaterThan(0);
    if (clip.file === recordings.menu) expect(clip.jump).toBeLessThan(0.005);
    else expect(clip.peak * 8 * 0.25).toBeLessThan(1);
  }
});

test("one corrupt clip leaves the other cues playable", async ({ page }) => {
  await observe(page);
  await page.addInitScript(() => {
    const fetchFile = window.fetch;
    window.fetch = (input, options) =>
      String(input).endsWith("/audio/miss.wav")
        ? Promise.resolve(new Response("corrupt audio"))
        : fetchFile(input, options);
  });
  await page.goto("/");
  await page.getByLabel("Settings").click();
  await expect
    .poll(() => page.evaluate(() => window.clips.decoded.length))
    .toBe(7);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await begin(page);
  expect(await page.evaluate(() => window.clips.started)).toContain(
    "countdown.wav",
  );
  await page.getByText("Quit").click();
});
