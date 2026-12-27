import { test, expect, type Page } from "@playwright/test";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function start(page: Page, training = false) {
  await page.goto("/");
  await click(page, "Start game");
  await page.getByLabel("Nickname").fill("River");
  if (training) {
    await click(page, "Practice");
    await page.getByLabel("Adaptive training").check();
  }
  await click(page, "Skip guide · Start now");
  await expect(page.locator(".canvas canvas")).toBeVisible();
}
async function hit(page: Page) {
  const point = await page
    .locator(".canvas canvas")
    .evaluate((el: HTMLCanvasElement) => {
      const d = el.getContext("2d")!.getImageData(0, 0, 600, 480).data,
        b = el.getBoundingClientRect();
      for (let i = 0; i < d.length; i += 4)
        if (d[i] < 150 && d[i + 1] > 200 && d[i + 2] > 240)
          return [
            b.x + (((i / 4) % 600) * b.width) / 600,
            b.y + ((Math.floor(i / 2400) + 30) * b.height) / 480,
          ];
      throw Error("No ring");
    });
  await page.mouse.click(point[0], point[1]);
}
async function finish(page: Page) {
  for (const t of ["Pattern Recall", "Decision Storm", "REFLEX PROFILE"]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(t, { exact: true })).toBeVisible();
  }
}
test("offline V3 analytics, charts and comparable progress persist", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.clock.install({ time: new Date("2026-12-27T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-27T00:00:02Z"));
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  for (let i = 1; i <= 2; i++) {
    await start(page);
    await page.clock.fastForward(3000);
    await page.clock.runFor(200);
    await expect(page.getByText(/Hit the rings/)).toBeVisible();
    for (let n = 0; n < 6; n++) {
      if (n) await page.clock.fastForward(930);
      await hit(page);
    }
    await finish(page);
    await expect(page.locator(".score")).toContainText("128 / 3000");
    await page.getByText("Skill Profile · V3 · VALID").click();
    await expect(
      page.getByRole("img", { name: /Successful ring times/ }),
    ).toBeVisible();
    await expect(page.locator(".analysis meter")).toHaveCount(4);
    await page.getByText(/Alias history/).click();
    await expect(
      page.getByText("Alias history · " + i + " attempts"),
    ).toBeVisible();
    await expect(page.getByText(/Recent mean/)).toBeVisible();
    if (i === 2) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        expect(
          await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        ).toBeTruthy();
        if (process.env.EVIDENCE)
          await page.screenshot({
            path: "docs/screens/analysis-" + width + ".png",
            fullPage: true,
            animations: "disabled",
          });
      }
    }
  }
  expect(errors).toEqual([]);
});
test("practice adjusts ring difficulty in both directions and never ranks", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-27T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-27T00:00:02Z"));
  await start(page, true);
  await page.clock.fastForward(3000);
  await page.clock.runFor(220);
  await expect(page.getByText(/Hit the rings/)).toBeVisible();
  for (let i = 0; i < 9; i++) {
    if (i) await page.clock.fastForward(930);
    await hit(page);
  }
  await page.clock.fastForward(950);
  await expect(page.getByText(/Advanced · 1/)).toBeVisible();
  await page.clock.fastForward(8800);
  await expect(page.getByText(/Intermediate · 1/)).toBeVisible();
  await finish(page);
  await page.getByText(/Skill Profile · V3/).click();
  await expect(page.getByText(/Intermediate → Advanced/)).toBeVisible();
  await expect(page.getByText("Challenge a friend")).toHaveCount(0);
  await page.goto("/");
  await click(page, "Leaderboard");
  await expect(page.getByText("0 completed sessions")).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("reflex-training-1")!).length,
    ),
  ).toBe(1);
});
