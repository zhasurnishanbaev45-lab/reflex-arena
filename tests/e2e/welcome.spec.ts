import { test, expect } from "@playwright/test";
test("keyboard tutorial, voluntary practice totals, replay and ratings", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("How to play");
  await page.locator(".warm summary").focus();
  await page.keyboard.press("Enter");
  await click("×");
  await expect(page.getByRole("status")).toContainText("cost points");
  await click("◎");
  for (const n of ["2", "8", "4"]) await click(n);
  await page.locator(".warm button").first().click();
  await page.locator(".warm button").last().click();
  await expect(page.getByRole("status")).toContainText("Ready");
  await click("Start game");
  await page.getByLabel("Nickname").fill("Guest");
  await click("Practice");
  const opt = page.getByLabel("Anonymous playtest");
  await expect(opt).not.toBeChecked();
  await opt.check();
  await click("Skip guide · Start now");
  await expect(page.locator(".canvas canvas")).toBeVisible();
  for (const title of ["Pattern Recall", "Decision Storm", "REFLEX PROFILE"]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
  await page.getByText("Optional anonymous ratings").click();
  await page.getByLabel(/Enjoyment/).selectOption("4");
  await click("Submit ratings");
  await click("Replay");
  await click("Begin countdown");
  await expect(page.locator(".canvas canvas")).toBeVisible();
  await click("Quit");
  const raw = await page.evaluate(() =>
    localStorage.getItem("reflex-study-v1")!,
  );
  expect(raw).not.toContain("Guest");
  expect(JSON.parse(raw)).toMatchObject({
    started: 2,
    completed: 1,
    replays: 1,
    abandoned: 1,
    enjoymentSum: 4,
    clarityCount: 0,
  });
});
test("touch interaction unlocks menu playback without a second tap", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  try {
    await page.addInitScript(() => {
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) document.body.dataset.loop = "yes";
        play.apply(this, args);
      };
    });
    await page.goto("/");
    await page.getByLabel("Settings").tap();
    await expect(page.locator("body")).toHaveAttribute("data-loop", "yes");
  } finally {
    await page.close();
  }
});
