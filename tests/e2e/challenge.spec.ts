import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { encode, decode } from "../../src/challenge";
const token = encode(
  {
    version: "v2",
    name: "Vega",
    points: [120, 130, 140],
    total: 390,
    seed: "arena-demo",
    timeline: Array.from({ length: 90 }, (_, i) =>
      i < 30 ? 120 : i < 60 ? 250 : 390,
    ),
  },
  "Mouse",
);
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
test("offline friend race, file rematch and local score isolation", async ({
  page,
  context,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto("/?play#race=" + token);
  await expect(page.getByText(/Vega/)).toBeVisible();
  await page.getByLabel("Nickname").fill("Nova");
  await click(page, "Continue");
  await click(page, "Begin countdown");
  await expect(page.locator(".canvas canvas")).toBeVisible();
  await page.clock.fastForward(4300);
  await expect(page.getByText("Ghost · Vega")).toBeVisible();
  for (const title of ["Pattern Recall", "Decision Storm"]) {
    await page.clock.fastForward(33400);
    await expect(page.getByText(title)).toBeVisible();
  }
  await page.clock.fastForward(33400);
  await expect(page.getByText(/390 behind Vega/)).toBeVisible();
  await page.getByText("Challenge a friend").click();
  await expect(page.getByText(/Local station/)).toBeVisible();
  const pending = page.waitForEvent("download");
  await click(page, "Download challenge");
  const file = await (await pending).path();
  expect(decode(readFileSync(file, "utf8")).seed).toBe("arena-demo");
  await click(page, "Rematch");
  await expect(page.getByText("Get ready")).toBeVisible();
  await click(page, "Home");
  await click(page, "Open challenge");
  await page.getByLabel("Challenge file").setInputFiles(file);
  await expect(page.getByText(/Nova/)).toBeVisible();
  await click(page, "Home");
  await click(page, "Leaderboard");
  await expect(page.getByText("0 completed sessions")).toBeVisible();
  await page.goto("/?invalid#race=RA1.bad");
  await expect(page.getByRole("alert")).toBeVisible();
});
for (const original of ["Mouse", "Touch", "Mouse + keys"]) {
  test.describe(original + " sender", () => {
    const touch = original !== "Touch";
    test.use({
      hasTouch: touch,
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
    });
    test("opposite input scores on the original ghost", async ({ page }) => {
      const source = decode(token);
      const link = encode({ ...source, version: "v2" }, original);
      expect(decode(link).timeline).toEqual(source.timeline);
      // Keep the same ring active between pixel sampling and dispatch.
      await page.clock.install({ time: new Date("2026-12-27T00:00:00Z") });
      await page.clock.pauseAt(new Date("2026-12-27T00:00:02Z"));
      await page.goto("/#race=" + link);
      await page.getByLabel("Nickname").fill("Receiver");
      await click(page, "Skip guide · Start now");
      const canvas = page.locator(".canvas canvas");
      await expect(canvas).toBeVisible();
      await page.clock.fastForward(3200);
      await expect(page.getByText(/Hit the rings/)).toBeVisible();
      const point = await canvas.evaluate((el: HTMLCanvasElement) => {
        const data = el.getContext("2d")!.getImageData(0, 0, 600, 480).data;
        const r = el.getBoundingClientRect();
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 1] > 200 && data[i + 2] > 240 && data[i] < 150)
            return {
              x: r.x + (((i / 4) % 600) * r.width) / 600,
              y: r.y + ((Math.floor(i / 2400) + 12) * r.height) / 480,
            };
        throw Error("Missing ring");
      });
      if (touch) await page.touchscreen.tap(point.x, point.y);
      else await page.mouse.click(point.x, point.y);
      await page.clock.runFor(40);
      await expect(page.getByText(/^[1-9]\d* pts/).first()).toBeVisible();
    });
  });
}
