import { expect, test } from "@playwright/test";
if (process.env.REALTIME)
  test("offline real-time booth rehearsal", async ({ page, context }) => {
    test.setTimeout(130000);
    await page.goto("/");
    await expect(page.getByText("Offline ready")).toBeVisible();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await page.getByText("Start game").click();
    await page.getByLabel("Nickname").fill("QA");
    await page.getByText("Continue").click();
    const start = Date.now();
    await page.getByText("Begin countdown").click();
    for (const [i, label] of [
      /Hit the rings/,
      /Watch · 3 tiles/,
      /^Select (circles|triangles|squares)/,
    ].entries()) {
      await expect(page.getByText(label)).toBeVisible({ timeout: 38000 });
      await page.screenshot({ path: "test-results/round-" + i + ".png" });
    }
    await expect(page.getByText(/Rank #1/)).toBeVisible({ timeout: 38000 });
    const duration = (Date.now() - start) / 1000;
    console.log("Elapsed seconds", duration);
    expect(duration).toBeGreaterThanOrEqual(99);
    expect(duration).toBeLessThan(105);
    await page.screenshot({ path: "test-results/report.png", fullPage: true });
  });
