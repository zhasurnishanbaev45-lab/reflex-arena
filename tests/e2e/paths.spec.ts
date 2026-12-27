import { test, expect } from "@playwright/test";
const base = process.env.ARENA_BASE || "/";
test("direct static routes, isolated worker, audio and offline gameplay", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await page.goto(base + "admin/");
  await expect(page.getByText("Create tournament")).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  expect(
    await page.evaluate(
      async () => new URL((await navigator.serviceWorker.ready).scope).pathname,
    ),
  ).toBe(base);
  await page.goto(base + "leaderboard/");
  await expect(page.getByLabel("Broadcast view")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel("Broadcast view")).toBeVisible();
  await page.goto(base + "admin/");
  await expect(page.getByText("Create tournament")).toBeVisible();
  await page.goto(base);
  expect(
    await page.evaluate(async (base) => {
      const paths = (
        await (await caches.open((await caches.keys())[0])).keys()
      ).map((r) => new URL(r.url).pathname);
      if (!paths.every((p) => p.startsWith(base))) return -1;
      const clips = paths.filter((p) => p.startsWith(base + "audio/"));
      for (const clip of clips)
        if (!(await (await fetch(clip)).arrayBuffer()).byteLength) return -1;
      return clips.length;
    }, base),
  ).toBe(8);
  await page.getByText("Start game").click();
  await page.getByLabel("Nickname").fill("Path");
  await page.getByText("Skip guide · Start now").click();
  await expect(page.locator(".canvas canvas")).toBeVisible();
  for (const title of ["Pattern Recall", "Decision Storm", "REFLEX PROFILE"]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
});
