import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Engine } from "../../src/game/engine";
import { seedFor, type Cup } from "../../src/event/model";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const file = (name: string) => "docs/screens/" + name + ".png";
async function capture(p: Page, name: string, selector?: string) {
  await p.evaluate(() => document.fonts.ready);
  const options = { path: file(name), animations: "disabled" as const };
  if (selector) await p.locator(selector).screenshot(options);
  else await p.screenshot({ ...options, fullPage: true });
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
}
if (process.env.EVIDENCE)
  test("capture real offline tournament, live race and cards", async ({
    page,
    context,
  }) => {
    test.setTimeout(150000);
    const desk = await context.newPage(),
      board = await context.newPage();
    await desk.setViewportSize({ width: 1440, height: 900 });
    await board.setViewportSize({ width: 1920, height: 1080 });
    desk.on("dialog", (d) => d.accept());
    await desk.goto("/admin");
    await desk.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await board.goto("/leaderboard");
    await desk.getByText("Create tournament", { exact: true }).click();
    await desk.getByLabel("Tournament name").fill("Campus Open");
    await desk.getByLabel("Event controls").selectOption("Mouse + keys");
    await click(desk, "Create draft");
    await click(desk, "Open registration");
    const names = ["Lyra", "Orion", "Nova"];
    for (const name of names) {
      await desk.getByLabel("Public alias").fill(name);
      await click(desk, "Register player");
      await expect(
        desk.locator(".desk article").filter({ hasText: name }),
      ).toBeVisible();
    }
    await click(desk, "Start qualification");
    await expect(
      desk.getByText("Close qualification", { exact: true }),
    ).toBeVisible();
    const pending = desk.waitForEvent("download");
    await click(desk, "Tournament JSON");
    const c: Cup = JSON.parse(
      readFileSync(await (await pending).path(), "utf8"),
    );
    await page.clock.install();
    await page.bringToFront();
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const finals of [false, true]) {
      for (const [i, name] of names.entries()) {
        const show = !finals && i === 2;
        const engine = new Engine(seedFor(c, finals), 0);
        await page.goto("/");
        await click(page, "Start game");
        await page.getByLabel("Nickname").fill(name);
        await click(page, "Skip guide · Start now");
        await expect(page.locator(".canvas canvas")).toBeVisible();
        await page.clock.fastForward(3190);
        await expect(page.getByText(/Hit the rings/)).toBeVisible();
        const box = (await page.locator(".canvas canvas").boundingBox())!;
        for (let n = 0; n < 6 + i * 3; n++) {
          if (n) await page.clock.fastForward(920);
          engine.tick(3190 + 930 * n);
          const target = engine.targets[0];
          await page.mouse.click(
            box.x + (box.width * target.x) / 600,
            box.y + (box.height * target.y) / 480,
          );
        }
        if (show) {
          await page.clock.fastForward(960);
          await expect(board.locator(".onAir")).toContainText(name);
          await capture(page, "signal");
          await capture(board, "live");
          await page.setViewportSize({ width: 390, height: 844 });
          await capture(page, "mobile");
          await page.setViewportSize({ width: 844, height: 390 });
          await capture(page, "landscape");
          await page.setViewportSize({ width: 1440, height: 900 });
        }
        await page.clock.fastForward(30000);
        await expect(page.getByText("Pattern Recall")).toBeVisible();
        await page.clock.fastForward(3090);
        await expect(page.getByText(/Watch ·/)).toBeVisible();
        engine.tick(33000);
        engine.tick(36000);
        if (show) await capture(page, "memory");
        await page.clock.fastForward(1800);
        await expect(page.getByText(/Repeat ·/)).toBeVisible();
        for (const k of engine.sequence)
          await page.keyboard.press(String(k + 1));
        await page.clock.fastForward(30000);
        await expect(page.getByText("Decision Storm")).toBeVisible();
        await page.clock.fastForward(3800);
        await expect(page.getByText(/^Select /)).toBeVisible();
        engine.tick(66000);
        for (let n = 0; n < 3 + i; n++) {
          if (n) await page.clock.fastForward(1950);
          engine.tick(70000 + n * 2000);
          for (const target of engine.targets.filter((t) => t.ok))
            await page.keyboard.press(String(target.index + 1));
        }
        if (show) {
          await page.clock.fastForward(2100);
          await capture(page, "decision");
        }
        await page.clock.fastForward(30000);
        await expect(page.getByText(/Player Rank #/)).toBeVisible();
        if (show) {
          await capture(page, "profile");
          await page.getByLabel("Card format").selectOption("Landscape");
          const image = page.waitForEvent("download");
          await click(page, "Save PNG");
          await (await image).saveAs(file("card"));
          await expect(page.getByText(/Challenge locked/)).toBeVisible();
        }
      }
      if (!finals) {
        await capture(desk, "dashboard", ".desk");
        await capture(board, "standings");
        await click(desk, "Close qualification");
        await expect(board.locator(".lineup")).toContainText("Waiting");
        await capture(board, "lineup");
        await page.getByText("Challenge a friend").click();
        const race = page.waitForEvent("download");
        await click(page, "Download challenge");
        const path = await (await race).path();
        await click(page, "Home");
        await click(page, "Open challenge");
        await page.getByLabel("Challenge file").setInputFiles(path);
        await expect(page.getByText(/Unverified ghost/)).toBeVisible();
        await capture(page, "challenge");
        await click(desk, "Start final");
        await expect(
          desk.getByText("Complete tournament", { exact: true }),
        ).toBeVisible();
      }
    }
    await click(desk, "Complete tournament");
    await expect(board.locator(".ceremony section")).toHaveCount(3);
    await capture(board, "championship");
    const win = desk.waitForEvent("download");
    await click(desk, "Champion card");
    await (await win).saveAs(file("champion-card"));
    const csv = desk.waitForEvent("download");
    await click(desk, "Results CSV");
    expect(
      readFileSync(await (await csv).path(), "utf8").split("\r\n"),
    ).toHaveLength(7);
  });
