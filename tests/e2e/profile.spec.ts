import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("offline interactive profile and all card sizes fit a long mobile alias", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.getByText("Start game").click();
  await page.getByLabel("Nickname").fill("WWWWWWWWWWWWWWWW");
  await page.getByText("Continue").click();
  await page.getByText("Begin countdown").click();
  await expect(page.locator(".canvas canvas")).toBeVisible();
  for (const label of [/Pattern Recall/, /Decision Storm/, /Player Rank #1/]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(label)).toBeVisible();
  }
  await page
    .getByLabel("Explore profile")
    .selectOption({ label: "Consistency" });
  await expect(page.getByText(/Requires two hits/)).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
  for (const [name, w, h] of [
    ["Square", 1080, 1080],
    ["Vertical", 1080, 1920],
    ["Landscape", 1920, 1080],
  ] as const) {
    await page.getByLabel("Card format").selectOption(name);
    const download = page.waitForEvent("download");
    await page.getByText("Save PNG").click();
    const png = await download;
    await png.saveAs("test-results/" + name + ".png");
    const bytes = readFileSync(await png.path());
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([w, h]);
  }
});
