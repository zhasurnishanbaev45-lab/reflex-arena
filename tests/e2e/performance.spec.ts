import { test, expect } from "@playwright/test";

if (process.env.PROFILE_CORE)
  test("offline frame and input observations", async ({ page, context }) => {
    const base = process.env.ARENA_BASE || "/";
    await page.goto(base);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const timing = () =>
      Math.round(
        (
          performance.getEntriesByType(
            "navigation",
          )[0] as PerformanceNavigationTiming
        ).loadEventEnd,
      );
    const initial = await page.evaluate(timing);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText("Offline ready")).toBeVisible();
    const offline = await page.evaluate(timing);
    const desk = await context.newPage();
    await desk.goto(base + "admin/");
    await desk.locator(".communityDesk summary").first().click();
    await desk.getByText("Create battle", { exact: true }).click();
    await desk.getByText("Start battle", { exact: true }).click();
    await expect(desk.getByText("Pause battle", { exact: true })).toBeVisible();
    const tv = await context.newPage();
    await tv.goto(base + "leaderboard/?core");
    await page.locator(".coreDoor").click();
    await page.getByLabel("Battle nickname").fill("Sample");
    await page.getByText("Attack core", { exact: true }).click();
    await expect(page.locator(".combat")).toBeVisible();
    const measure = () =>
      new Promise<number[]>((ok) => {
        const samples: number[] = [];
        let start = 0,
          last = 0;
        function frame(t: number) {
          if (!start) start = t;
          else samples.push(t - last);
          last = t;
          if (t - start < 6000) requestAnimationFrame(frame);
          else ok(samples);
        }
        requestAnimationFrame(frame);
      });
    const frames = Promise.all([page.evaluate(measure), tv.evaluate(measure)]);
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        () => {
          const at = performance.now();
          const observer = new MutationObserver(() => {
            if (
              !document
                .querySelector(".combat p")
                ?.textContent?.includes("1/23 locks")
            )
              return;
            document.body.dataset.commit = String(performance.now() - at);
            observer.disconnect();
          });
          observer.observe(document.querySelector(".combat")!, {
            characterData: true,
            childList: true,
            subtree: true,
          });
        },
        { once: true, capture: true },
      );
    });
    await page.locator(".lit").click();
    await expect(page.locator(".combat p")).toContainText("1/23 locks");
    const domMs = await page.evaluate(() =>
      Number(document.body.dataset.commit),
    );
    const metrics = (await frames).map((times) => ({
      callbacksPerSecond: Math.round(
        (times.length * 1000) / times.reduce((a, b) => a + b, 0),
      ),
      p95: Math.round(
        times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)],
      ),
    }));
    console.log(JSON.stringify({ initial, offline, domMs, metrics }));
  });
