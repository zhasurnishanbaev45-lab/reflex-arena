import { test, expect, type Page } from "@playwright/test";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function join(p: Page, practice = false) {
  await click(p, "Start game");
  await p.getByLabel("Nickname").fill("SkyPlayer");
  if (practice) await click(p, "Practice");
  await click(p, "Continue");
  await click(p, "Begin countdown");
  await expect(p.locator("canvas")).toBeVisible();
}
async function finish(p: Page) {
  for (const title of ["Signal Rush", "Pattern Recall", "Decision Storm"]) {
    await expect(p.getByRole("heading", { name: title })).toBeVisible();
    await p.clock.fastForward(3200);
    await expect(p.getByText(/\d+s$/).first()).toBeVisible();
    if (title === "Signal Rush") {
      const point = await p
        .locator("canvas")
        .evaluate((el: HTMLCanvasElement) => {
          const data = el.getContext("2d")!.getImageData(0, 0, 600, 480).data;
          let x = 0,
            y = 0,
            n = 0;
          for (let i = 0; i < data.length; i += 4)
            if (data[i + 1] > 200 && data[i + 2] > 240 && data[i] < 150) {
              x += (i / 4) % 600;
              y += Math.floor(i / 2400);
              n++;
            }
          return {
            x: ((x / n) * el.clientWidth) / 600,
            y: ((y / n) * el.clientHeight) / 480,
          };
        });
      await p.locator("canvas").click({ position: point });
      await expect(p.getByText(/^[1-9]\d* pts/)).toBeVisible();
    }
    await p.clock.fastForward(30100);
  }
  await expect(p.getByText("/ 3000", { exact: true })).toBeVisible();
}
test("offline ranked completion, live spectator, reload, export, restore and next player", async ({
  page,
  context,
}) => {
  const board = await context.newPage();
  await board.goto("/leaderboard");
  await page.bringToFront();
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByText("Offline ready")).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Offline ready")).toBeVisible();
  await join(page);
  await finish(page);
  await expect(board.getByText("1 completed sessions")).toBeVisible();
  await expect(page.getByText(/Rank #1/)).toBeVisible();
  await click(page, "Next player");
  await expect(page.getByLabel("Nickname")).toHaveValue("");
  await board.reload();
  await expect(board.getByText("1 completed sessions")).toBeVisible();
  await page.goto("/admin");
  const exported = page.waitForEvent("download");
  await click(page, "Export all JSON");
  const file = await (await exported).path();
  page.once("dialog", (d) => d.dismiss());
  await click(page, "Clear all competition data");
  await expect(page.getByText(/1 ranked runs/)).toBeVisible();
  await page.getByLabel("Restore backup").setInputFiles(file);
  await expect(page.getByText(/1 ranked runs/)).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await click(page, "Clear all competition data");
  await expect(board.getByText("0 completed sessions")).toBeVisible();
  await page.getByLabel("Restore backup").setInputFiles(file);
  await expect(board.getByText("1 completed sessions")).toBeVisible();
});
test("practice, pause and replay stay unranked", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await join(page, true);
  await page.clock.fastForward(3100);
  await click(page, "Pause");
  await click(page, "Resume");
  await finish(page);
  await click(page, "Replay");
  await expect(page.getByText("Get ready")).toBeVisible();
  await click(page, "Leaderboard");
  await expect(page.getByText("0 completed sessions")).toBeVisible();
});
test("mobile layout, accessibility, invalid names, interruption", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await click(page, "Settings");
  await page.getByLabel("High contrast").check();
  await page.getByLabel("Reduce motion").check();
  await page.reload();
  await expect(page.locator(".contrast.still")).toBeVisible();
  await click(page, "Start game");
  await click(page, "Continue");
  await expect(page.getByRole("alert")).toBeVisible();
  await click(page, "Home");
  await join(page);
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.getByText("Run interrupted")).toBeVisible();
  await click(page, "Leaderboard");
  await expect(page.getByText("0 completed sessions")).toBeVisible();
});
test("20 resets leave one live canvas per run", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  for (let i = 0; i < 20; i++) {
    await join(page);
    await expect(page.locator("canvas")).toHaveCount(1);
    await click(page, "Quit");
    await expect(page.locator(".field")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
test("desktop and phone screenshots", async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByText("Offline ready")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "docs/home-" + width + ".png",
      animations: "disabled",
    });
  }
});
test("booth competition settings and idle reset", async ({ page }) => {
  await page.clock.install();
  await page.goto("/admin");
  await page.getByLabel("Competition name").fill("Finals");
  await page.getByLabel("Allow practice").uncheck();
  await page.getByLabel("Ranked controls").selectOption("Touch");
  await page.getByLabel("Idle reset").fill("15");
  page.once("dialog", (d) => d.accept());
  await click(page, "Save configuration");
  await click(page, "New player");
  await expect(page.getByText(/Finals .*Touch/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Practice" })).toHaveCount(0);
  // Wait for the player form to mount before jumping the virtual clock.
  const alias = page.getByLabel("Nickname");
  await alias.click();
  await page.clock.fastForward(10000);
  await alias.press("A");
  await page.clock.fastForward(6000);
  await expect(alias).toHaveValue("A");
  await page.clock.fastForward(10000);
  await expect(page.getByText("Start game")).toBeVisible();
});
test("keyboard competition completes a sequence and selects matches", async ({
  page,
}) => {
  const { Engine } = await import("../../src/game/engine");
  const seed = "Daily Arena · 2026-12-26 · Mouse + keys · v2";
  const reference = new Engine(seed, 0);
  await page.clock.install();
  await page.goto("/admin");
  await page.getByLabel("Heat scoring").selectOption("v2");
  await page.getByLabel("Seed date").fill("2026-12-26");
  await page.getByLabel("Ranked controls").selectOption("Mouse + keys");
  page.once("dialog", (d) => d.accept());
  await click(page, "Save configuration");
  await page.goto("/");
  await join(page);
  await page.clock.fastForward(33200);
  await expect(page.getByText("Pattern Recall")).toBeVisible();
  reference.tick(33000);
  reference.tick(36000);
  await page.clock.fastForward(4900);
  await expect(page.getByText("Repeat · 0 / 3")).toBeVisible();
  for (const n of reference.sequence) await page.keyboard.press(String(n + 1));
  await expect(page.getByText("120 pts")).toBeVisible();
  await page.clock.fastForward(29000);
  await expect(page.getByText("Decision Storm")).toBeVisible();
  reference.tick(66000);
  reference.tick(70000);
  await page.clock.fastForward(3900);
  await expect(
    page.getByText(/^Select (squares|circles|triangles)$/),
  ).toBeVisible();
  for (const t of reference.targets.filter((t) => t.ok))
    await page.keyboard.press(String(t.index + 1));
  await expect(page.getByText("187 pts")).toBeVisible();
});
test.describe("tablet", () => {
  test.use({ hasTouch: true, viewport: { width: 820, height: 1024 } });
  test("ranked touch hits a ring", async ({ page }) => {
    await page.clock.install();
    await page.goto("/admin");
    await page.getByLabel("Ranked controls").selectOption("Touch");
    page.once("dialog", (d) => d.accept());
    await click(page, "Save configuration");
    await page.goto("/");
    await join(page);
    await page.clock.fastForward(3150);
    await expect(page.getByText(/Hit the rings/)).toBeVisible();
    const point = await page
      .locator("canvas")
      .evaluate((el: HTMLCanvasElement) => {
        const ctx = el.getContext("2d")!,
          r = el.getBoundingClientRect();
        const data = ctx.getImageData(0, 0, 600, 480).data;
        for (let i = 0; i < data.length; i += 4)
          if (data[i + 1] > 200 && data[i + 2] > 240 && data[i] < 150)
            return [
              r.left + (((i / 4) % 600) * r.width) / 600,
              r.top + ((Math.floor(i / 2400) + 10) * r.height) / 480,
            ];
        throw Error("no ring");
      });
    await page.mouse.click(point[0], point[1]);
    await expect(page.getByText("0 pts", { exact: true })).toBeVisible();
    await page.touchscreen.tap(point[0], point[1]);
    await expect(page.getByText(/^[1-9]\d* pts/)).toBeVisible();
  });
});

for (const controls of ["Mouse", "Touch"]) {
  test.describe(controls + " decisions", () => {
    const touch = controls === "Touch";
    test.use({
      hasTouch: touch,
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      reducedMotion: touch ? "reduce" : "no-preference",
    });
    test("scaled corner and adjacent empty space give opposite feedback", async ({
      page,
    }) => {
      const { Engine } = await import("../../src/game/engine");
      const date = "2026-12-26";
      const reference = new Engine(
        "Daily Arena · " + date + " · " + controls + " · v2",
        0,
      );
      for (const t of [33000, 36000, 66000, 70000]) reference.tick(t);
      const group = (2 - reference.rule + 3) % 3;
      reference.tick(70000 + group * 10000);
      const target = reference.targets.find((t) => t.ok)!;
      expect(target.kind).toBe(2);
      await page.clock.install();
      await page.goto("/admin");
      await page.getByLabel("Heat scoring").selectOption("v2");
      await page.getByLabel("Seed date").fill(date);
      await page.getByLabel("Ranked controls").selectOption(controls);
      page.once("dialog", (d) => d.accept());
      await click(page, "Save configuration");
      await page.goto("/");
      await join(page);
      for (const title of ["Pattern Recall", "Decision Storm"]) {
        await page.clock.fastForward(33200);
        await expect(page.getByText(title)).toBeVisible();
      }
      await page.clock.fastForward(3900 + group * 10000);
      await expect(page.getByText("Select squares")).toBeVisible();
      const box = (await page.locator("canvas").boundingBox())!;
      const press = async (dx: number, dy: number) => {
        const x = box.x + ((target.x + dx) * box.width) / 600,
          y = box.y + ((target.y + dy) * box.height) / 480;
        if (touch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      };
      await press(51, 0);
      await expect(page.locator(".impact.bad")).toHaveText("×");
      await expect(page.getByText("3 left")).toBeVisible();
      await press(42, 42);
      await expect(page.locator(".impact.good")).toHaveText("✓");
      await expect(page.locator(".impact")).toHaveCSS(
        "animation-name",
        touch ? "none" : "burst",
      );
      await expect(page.getByText("2 left")).toBeVisible();
      await page.clock.fastForward(250);
      await expect(page.locator(".impact")).toHaveCount(0);
      if (touch) {
        await page.setViewportSize({ width: 844, height: 390 });
        const quit = page.getByRole("button", { name: "Quit" });
        await expect(quit).toBeInViewport();
        expect((await quit.boundingBox())!.height).toBeGreaterThanOrEqual(40);
        await expect(page.locator("canvas")).toBeInViewport({ ratio: 1 });
      }
    });
  });
}
