import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
async function join(p: Page, name: string) {
  await p.getByLabel("Nickname").fill(name);
  await click(p, "Continue");
  if (name === "TestRunner0") await snap(p, "brief");
  await click(p, "Begin countdown");
  await expect(p.locator(".canvas canvas")).toBeVisible();
}
async function snap(p: Page, name: string) {
  await p.screenshot({
    path: "test-results/" + name + ".png",
    animations: "disabled",
    fullPage: true,
  });
  expect(await p.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(
    true,
  );
}
async function backup(p: Page) {
  const download = p.waitForEvent("download");
  await click(p, "Export all JSON");
  return JSON.parse(readFileSync(await (await download).path(), "utf8"));
}
test("offline rival playback, new record, PNG and full spectator display", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const board = await context.newPage();
  await board.goto("/leaderboard");
  await page.bringToFront();
  await page.clock.install();
  await page.goto("/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.setViewportSize({ width: 1280, height: 720 });
  await click(page, "Start game");
  for (let i = 0; i < 11; i++) {
    await join(page, i === 10 ? "testrunner0" : "TestRunner" + i);
    await page.clock.fastForward(3200);
    await expect(page.getByText(/Hit the rings/)).toBeVisible();
    if (i === 0) {
      await expect(page.getByText("Solo")).toBeVisible();
      for (let j = 0; j < 16; j++) {
        const point = await page
          .locator("canvas")
          .evaluate((el: HTMLCanvasElement) => {
            const d = el.getContext("2d")!.getImageData(0, 0, 600, 480).data;
            for (let k = 0; k < d.length; k += 4)
              if (d[k] < 150 && d[k + 1] > 200 && d[k + 2] > 240)
                return {
                  x: (((k / 4) % 600) * el.clientWidth) / 600,
                  y: ((Math.floor(k / 2400) + 35) * el.clientHeight) / 480,
                };
          });
        if (point) await page.locator("canvas").click({ position: point });
        await page.clock.fastForward(800);
      }
    } else if (i === 1) {
      await page.clock.fastForward(1200);
      await expect(page.getByText("Ghost · TestRunner0")).toBeVisible();
      await expect(page.getByText(/Behind −/)).toBeVisible();
      await snap(page, "race");
      await page.setViewportSize({ width: 390, height: 844 });
      await snap(page, "phone");
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.clock.fastForward(30000);
    await expect(page.getByText("Pattern Recall")).toBeVisible();
    await page.clock.fastForward(3250);
    await expect(page.getByText(/Watch ·/)).toBeVisible();
    if (i === 1) await snap(page, "memory");
    await page.clock.fastForward(30000);
    await expect(page.getByText("Decision Storm")).toBeVisible();
    await page.clock.fastForward(3900);
    await expect(page.getByText(/^Select /)).toBeVisible();
    if (i === 1) await snap(page, "storm");
    await page.clock.fastForward(30000);
    await expect(page.getByText(/Rank #/)).toBeVisible();
    if (i === 0) {
      await expect(board.getByText("New record!")).toBeVisible();
      await snap(page, "results");
      const download = page.waitForEvent("download");
      await click(page, "Save PNG");
      const png = await download;
      await png.saveAs("test-results/card.png");
      const file = readFileSync(await png.path());
      expect(file.subarray(1, 4).toString()).toBe("PNG");
      expect(file.readUInt32BE(16)).toBe(1500);
    }
    if (i === 10) {
      await expect(page.getByText(/below personal best/)).toBeVisible();
      await expect(page.getByText(/Player Rank #1/)).toBeVisible();
      await page
        .getByRole("main")
        .getByRole("button", { name: "Leaderboard" })
        .click();
      for (const mode of ["Competition", "Today"]) {
        await click(page, mode);
        const top = page.locator(".split > div:first-child article");
        await expect(top).toHaveCount(10);
        await expect(top.first().locator("b")).toHaveText("TestRunner0");
        await expect(top.last().locator("b")).toHaveText("TestRunner9");
      }
      await click(page, "Results");
    }
    await click(page, "Next player");
  }
  await expect(board.getByText("11 completed sessions")).toBeVisible();
  await expect(board.locator(".place:not(.recent)")).toHaveCount(10);
  await expect(board.locator(".place:not(.recent) b")).toHaveText(
    Array.from({ length: 10 }, (_, i) => "TestRunner" + i),
  );
  await expect(board.locator(".recent b").first()).toHaveText("testrunner0");
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await board.setViewportSize({ width, height });
    await snap(board, "board-" + width);
    expect(
      await board.evaluate(() => document.body.scrollHeight),
    ).toBeLessThanOrEqual(height);
  }
  await page.goto("/admin");
  const rows = await backup(page);
  expect(rows).toHaveLength(11);
  expect(rows[0].timeline).toHaveLength(90);
  expect(rows[0].timeline[0]).toBeGreaterThan(0);
  expect(rows[0].timeline[89]).toBe(rows[0].total);
});
test("saved heats isolate seeds and switch back to legacy scores", async ({
  page,
  context,
}) => {
  const board = await context.newPage();
  await board.goto("/leaderboard");
  await page.bringToFront();
  await page.clock.install();
  await page.goto("/admin");
  await page.getByLabel("Heat scoring").selectOption("v2");
  page.once("dialog", (d) => d.accept());
  await click(page, "Save configuration");
  await page.goto("/");
  await click(page, "Start game");
  await join(page, "Legacy");
  for (let i = 0; i < 3; i++) {
    await page.clock.fastForward(3400);
    await page.clock.fastForward(30100);
  }
  await expect(page.getByText(/Rank #1/)).toBeVisible();
  await page.goto("/admin");
  const rows = await backup(page);
  const seed = rows[0].competition.replace(" · v2", " · v1");
  const archived = {
    ...rows[0],
    version: "v1",
    seed,
    competition: seed,
    id: "archive",
  };
  delete archived.scoringVersion;
  delete rows[0].timeline;
  page.on("dialog", (d) => d.accept());
  await click(page, "Clear all competition data");
  await expect(board.getByText("0 completed sessions")).toBeVisible();
  await page.getByLabel("Restore backup").setInputFiles({
    name: "legacy.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify([...rows, archived])),
  });
  await expect(board.getByText("1 completed sessions")).toBeVisible();
  await expect(page.getByText(/2 ranked runs/)).toBeVisible();
  expect(await backup(page)).toContainEqual(archived);
  await page.getByLabel("Heat scoring").selectOption("v3");
  await click(page, "Save configuration");
  await expect(board.getByText("0 completed sessions")).toBeVisible();
  await page.getByLabel("Heat scoring").selectOption("v2");
  await click(page, "Save configuration");
  await expect(board.getByText("1 completed sessions")).toBeVisible();
  await page.getByLabel("Heat name").fill("Finals");
  await click(page, "Save configuration");
  await expect(board.getByText("0 completed sessions")).toBeVisible();
  await click(page, "Rotate seed");
  await click(page, "Save configuration");
  await expect(board.getByText("Finals · S2", { exact: true })).toBeVisible();
  await page
    .getByLabel("Load a heat")
    .selectOption({ label: rows[0].competition });
  await click(page, "Save configuration");
  await expect(board.getByText("1 completed sessions")).toBeVisible();
  await click(page, "New player");
  await join(page, "Newcomer");
  await expect(page.getByText("Solo")).toBeVisible();
});
