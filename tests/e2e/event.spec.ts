import { test, expect, type Page } from "@playwright/test";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
async function start(page: Page, name: string) {
  await page.bringToFront();
  await page.goto("/");
  await click(page, "Start game");
  await page.getByLabel("Nickname").fill(name);
  await click(page, "Continue");
  await click(page, "Begin countdown");
  await expect(page.locator(".canvas canvas")).toBeVisible();
}
async function finish(page: Page) {
  await page.clock.fastForward(33500);
  await expect(page.getByText("Pattern Recall")).toBeVisible();
  await page.clock.fastForward(33500);
  await expect(page.getByText("Decision Storm")).toBeVisible();
  await page.clock.fastForward(33500);
  await expect(page.getByText(/Player Rank #/)).toBeVisible();
}
test("offline cup, serialized attempts, broadcast reconnection and verified restore", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const desk = await context.newPage();
  desk.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? "hardware" : undefined),
  );
  await desk.goto("/admin");
  await desk.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await desk.reload();
  await desk.getByText("Create tournament", { exact: true }).click();
  await desk.getByLabel("Tournament name").fill("Campus Open");
  await desk.getByLabel("Qualification attempts").fill("1");
  await click(desk, "Create draft");
  await click(desk, "Open registration");
  for (const name of ["Sky", "Zen"]) {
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
  await desk.reload();
  await expect(
    desk.getByText("Close qualification", { exact: true }),
  ).toBeVisible();
  await page.clock.install();
  await page.bringToFront();
  await start(page, "Sky");
  const board = await context.newPage();
  await board.goto("/leaderboard");
  await expect(board.locator(".onAir")).toContainText("Sky");
  await board.reload();
  await expect(board.locator(".onAir")).toContainText("Sky");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(board.locator(".onAir")).toHaveCount(0);
  await expect(
    desk.getByText("Close qualification", { exact: true }),
  ).toBeVisible();
  await expect(desk.getByText(/DNF · Qualification/)).toBeVisible();
  await click(desk, "Restore attempt · Sky");
  await expect(desk.getByText(/Restored · hardware/)).toBeVisible();
  await start(page, "Sky");
  await finish(page);
  await startDenied();
  async function startDenied() {
    await click(page, "Replay");
    await click(page, "Begin countdown");
    await expect(page.getByRole("alert")).toContainText("eligible");
  }
  await start(page, "Zen");
  await finish(page);
  await click(desk, "Close qualification");
  await expect(board.locator(".lineup")).toContainText("Waiting");
  await click(desk, "Start final");
  await start(page, "Sky");
  await finish(page);
  await expect(board.locator(".lineup")).toContainText("Played");
  await start(page, "Zen");
  await finish(page);
  await click(desk, "Complete tournament");
  await expect(board.locator(".ceremony")).toContainText("Champion");
  const file = desk.waitForEvent("download");
  await click(desk, "Tournament JSON");
  const path = await (await file).path();
  await click(desk, "Archive tournament");
  await expect(desk.getByText(/Event history · 1/)).toBeVisible();
  await desk.reload();
  await expect(desk.getByText(/Event history · 1/)).toBeVisible();
  const fresh = await context.browser()!.newContext();
  try {
    const restored = await fresh.newPage();
    restored.on("dialog", (d) => d.accept());
    await restored.goto(new URL("/admin", desk.url()).href);
    await restored.waitForFunction(() => !!navigator.serviceWorker.controller);
    await fresh.setOffline(true);
    await restored.reload();
    await restored.getByText(/Event history/).click();
    await restored.getByLabel("Restore tournament").setInputFiles(path);
    await expect(restored.locator(".ceremony")).toContainText("Champion");
    await restored.reload();
    await expect(restored.locator(".ceremony")).toContainText("Champion");
  } finally {
    await fresh.close();
  }
});
test("late entry, quit, abandoned seat, moderation and spectator no-show", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const desk = await context.newPage();
  desk.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? "review" : undefined),
  );
  await desk.goto("/admin");
  await desk.getByText("Create tournament").click();
  await desk.getByLabel("Tournament name").fill("Campus");
  await desk.getByLabel("Allow registration").check();
  await click(desk, "Create draft");
  await click(desk, "Open registration");
  for (const name of ["Sky", "Zen"]) {
    await desk.getByLabel("Public alias").fill(name);
    await click(desk, "Register player");
    await expect(
      desk.locator(".desk article").filter({ hasText: name }),
    ).toBeVisible();
    if (name === "Sky") {
      await click(desk, "Start qualification");
      await expect(desk.getByText("Close qualification")).toBeVisible();
    }
  }
  await page.clock.install();
  await start(page, "Sky");
  await click(page, "Quit");
  await expect(desk.getByText(/DNF · Qualification/)).toHaveCount(1);
  await start(page, "Sky");
  await page.reload();
  await expect(desk.getByText(/Release station/)).toBeVisible();
  await click(desk, "Release station · Sky");
  await expect(desk.getByText(/DNF · Qualification/)).toHaveCount(2);
  await click(page, "Start game");
  await page.getByLabel("Nickname").fill("Sky");
  await click(page, "Skip guide · Start now");
  await expect(page.getByRole("alert")).toContainText("eligible");
  await desk.getByText("Restore attempt · Sky").first().click();
  await expect(desk.getByText(/Restored · review/)).toBeVisible();
  for (const name of ["Sky", "Zen"]) {
    await start(page, name);
    await finish(page);
  }
  await page
    .getByRole("main")
    .getByRole("button", { name: "Leaderboard" })
    .click();
  await expect(page.getByText("2 completed sessions")).toBeVisible();
  await expect(page.getByText("Export JSON")).toHaveCount(0);
  await click(desk, "Close qualification");
  const board = await context.newPage();
  await board.goto("/leaderboard");
  await expect(board.locator(".lineup")).toContainText("Sky");
  await desk.getByText("Participants and decisions").click();
  await click(desk, "Hide · Sky");
  await expect(board.locator(".lineup")).toContainText("Player-1");
  await click(desk, "Start final");
  await expect(desk.getByText("Complete tournament")).toBeVisible();
  await click(desk, "No-show · Zen");
  await expect(board.locator(".lineup")).toContainText("No-show");
  await board.reload();
  await expect(board.locator(".lineup")).toContainText("No-show");
  await start(page, "Player-1");
  await finish(page);
  await click(desk, "Complete tournament");
  await expect(board.locator(".ceremony section")).toHaveCount(1);
});
