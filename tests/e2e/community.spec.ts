import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { restoreBattle } from "../../src/community/model";
const base = process.env.ARENA_BASE || "/";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function setup(desk: Page, hp: number, manual = false) {
  await desk.goto(base + "admin/");
  await desk.locator(".communityDesk summary").first().click();
  await desk.getByLabel("Starting HP").fill(String(hp));
  if (manual) await desk.getByLabel("Core-1 credit").selectOption("manual");
  await button(desk, "Create battle").click();
  await button(desk, "Start battle").click();
  await expect(button(desk, "Pause battle")).toBeVisible();
}
async function open(page: Page) {
  await page.clock.install({ time: new Date("2026-12-27T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-27T00:00:02Z"));
  await page.goto(base);
  await page.locator(".coreDoor").click();
}
async function enter(page: Page, name: string) {
  await page.getByLabel("Battle nickname").fill(name);
  await button(page, "Attack core").click();
  await expect(page.locator(".combat")).toBeVisible();
}
async function strike(page: Page) {
  for (const ms of [2800, 1500]) {
    await page.clock.fastForward(ms);
    const target = page.locator(".lit");
    await expect(target).toHaveCount(1);
    await page.keyboard.press(
      String(Number(await target.getAttribute("data-node")) + 1),
    );
  }
  await page.clock.fastForward(47000);
}
async function check(page: Page, name: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBeTruthy();
  if (process.env.CORE_SHOTS)
    await page.screenshot({
      path: "docs/screens/34/" + name + width + ".png",
      animations: "disabled",
    });
}
test("offline battle to victory, TV refresh, handoff, archive and restore", async ({
  page,
  context,
  browser,
}) => {
  test.setTimeout(65000);
  const desk = await context.newPage(),
    tv = await context.newPage();
  const errors: string[] = [];
  for (const p of [desk, tv, page]) {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
  }
  desk.on("dialog", (d) => d.accept());
  await setup(desk, 260);
  await desk.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await tv.goto(base + "leaderboard/?core");
  await open(page);
  await expect(button(page, "Attack core")).toBeVisible();
  await check(page, "join", 390, 844);
  for (const [i, name] of ["Nova", "Vega", "Sky"].entries()) {
    await enter(page, name);
    await expect(tv.locator(".tvGrid h2")).toHaveText(name);
    if (i === 0) {
      await check(tv, "live", 1280, 720);
      await check(tv, "live", 1920, 1080);
      await check(page, "combat", 390, 844);
      await check(page, "combat", 844, 390);
      await check(page, "combat", 1440, 900);
    }
    if (i === 1) await check(tv, "breach", 1920, 1080);
    if (i === 2) await check(tv, "overdrive", 1920, 1080);
    await strike(page);
    await expect(button(page, "Next player")).toBeVisible();
    await expect(tv.locator(".coreBoard")).toContainText(name);
    if (i === 0) {
      await expect(tv.locator(".ticker")).toContainText("1 contributor ·");
      await check(page, "confirmed", 1440, 900);
    }
    if (i < 2) {
      await expect(tv.locator(".coreHealth")).toContainText(
        i ? "Overdrive" : "System Breach",
      );
      await tv.reload();
      await expect(tv.locator(".coreBoard")).toContainText(name);
      if (i === 0) {
        await expect(tv.locator(".ticker")).toContainText("1 contributor ·");
        await check(page, "confirmed", 1440, 900);
      }
      await button(page, "Next player").click();
    }
  }
  await expect(tv.getByText("CORE DEFEATED")).toBeVisible();
  await check(tv, "victory", 1920, 1080);
  const png = page.waitForEvent("download");
  await button(page, "Community PNG").click();
  expect(readFileSync(await (await png).path()).readUInt32BE(16)).toBe(1200);
  await page.reload();
  await page.locator(".coreDoor").click();
  await expect(page.getByText("CORE DEFEATED")).toBeVisible();
  await button(desk, "Archive victory").click();
  await desk.getByText("Battle archives & restore").click();
  const file = desk.waitForEvent("download");
  await button(desk, "Export · Community Showdown").click();
  const path = await (await file).path();
  const b = restoreBattle(JSON.parse(readFileSync(path, "utf8")));
  expect(b.state).toBe("Archived");
  expect(b.crossings).toHaveLength(2);
  const fresh = await browser.newPage();
  try {
    await fresh.goto(desk.url());
    await fresh.locator(".communityDesk summary").first().click();
    await fresh.getByText("Battle archives & restore").click();
    await fresh.getByLabel("Restore battle").setInputFiles(path);
    await expect(button(fresh, "Export · Community Showdown")).toBeVisible();
  } finally {
    await fresh.close();
  }
  expect(errors).toEqual([]);
});
test("blocked damage write survives reload, pending review and rejection", async ({
  page,
  context,
}) => {
  const desk = await context.newPage();
  desk.on("dialog", (d) => d.accept("Supervised"));
  await setup(desk, 1000, true);
  await open(page);
  await enter(page, "Alpha");
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "events") throw Error("QA quota");
      return put.apply(this, args);
    };
  });
  await strike(page);
  await expect(button(page, "Retry finish")).toBeVisible();
  await page.reload();
  await page.locator(".coreDoor").click();
  await button(page, "Recover finish").click();
  await expect(page.getByText(/under review/)).toBeVisible();
  await desk.reload();
  await desk.locator(".communityDesk summary").first().click();
  await expect(desk.locator(".hp").first()).toHaveAttribute(
    "aria-valuenow",
    "1000",
  );
  await button(desk, "approve").click();
  await expect(button(desk, "reverse")).toBeVisible();
  await button(page, "Next player").click();
  await enter(page, "Beta");
  await strike(page);
  await button(desk, "reject").click();
  await expect(desk.getByText(/Beta · Rejected/)).toBeVisible();
  await button(desk, "reverse").click();
  await expect(desk.locator(".hp").first()).toHaveAttribute(
    "aria-valuenow",
    "1000",
  );
});
test("concurrent short starts, interrupted seat and operator recovery", async ({
  page,
  context,
}) => {
  const desk = await context.newPage(),
    other = await context.newPage();
  desk.on("dialog", (d) => d.accept("Interrupted"));
  await setup(desk, 500);
  await Promise.all(
    [page, other].map(async (p) => {
      await open(p);
      await p.getByLabel("Battle nickname").fill("Test");
    }),
  );
  await Promise.all(
    [page, other].map((p) =>
      button(p, "Attack core")
        .click({ timeout: 1500 })
        .catch(() => {}),
    ),
  );
  await expect
    .poll(
      async () =>
        (await page.locator(".combat").count()) +
        (await other.locator(".combat").count()),
    )
    .toBe(1);
  await page.reload();
  await other.reload();
  await button(desk, "Release interrupted session").click();
  await expect(button(desk, "Pause battle")).toBeVisible();
});
test.describe("Express touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("touch, resize, pattern and surge, score isolation", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-12-27T00:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-27T00:00:02Z"));
    await page.goto(base);
    await page.getByText("Express · 51s").tap();
    await page.getByLabel("Battle nickname").fill("Touch");
    await button(page, "Start Express").tap();
    await expect(page.locator(".combat")).toBeVisible();
    await page.clock.fastForward(2800);
    await page.locator(".lit").tap();
    await expect(page.getByText(/1\/23 locks/)).toBeVisible();
    await page.clock.fastForward(16300);
    const seq = [];
    for (let i = 0; i < 3; i++) {
      seq.push(await page.locator(".lit").getAttribute("data-node"));
      await page.clock.fastForward(500);
    }
    for (const n of seq) await page.locator('[data-node="' + n + '"]').tap();
    await check(page, "touch", 844, 390);
    await page.clock.fastForward(15700);
    const symbol = (await page.locator(".combat strong").innerText()).slice(-1);
    await page.locator("[data-node]").filter({ hasText: symbol }).tap();
    await page.clock.fastForward(15000);
    await expect(page.getByText(/3\/23 locks/)).toBeVisible();
    await button(page, "← Home").click();
    await button(page, "Leaderboard").click();
    await expect(page.getByText("0 completed sessions")).toBeVisible();
  });
});
if (process.env.ENDURANCE)
  test("100 accelerated offline handoffs", async ({ page, context }) => {
    test.setTimeout(300000);
    const desk = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await setup(desk, 50000);
    await desk.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await open(page);
    const times: number[] = [];
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    for (let i = 1; i <= 100; i++) {
      await enter(page, "QA" + i);
      await strike(page);
      await expect(button(page, "Next player")).toBeVisible();
      const start = Date.now();
      await button(page, "Next player").click();
      await expect(button(page, "Attack core")).toBeVisible();
      times.push(Date.now() - start);
      if (i % 25 === 0 || i === 1) {
        expect(await page.locator("canvas").count()).toBe(0);
        await cdp.send("HeapProfiler.collectGarbage");
        console.log(
          i,
          (await cdp.send("Performance.getMetrics")).metrics.filter((x) =>
            ["JSHeapUsedSize", "JSEventListeners", "Nodes"].includes(x.name),
          ),
        );
      }
    }
    const file = desk.waitForEvent("download");
    await button(desk, "Export · Community Showdown").click();
    const b = restoreBattle(
      JSON.parse(readFileSync(await (await file).path(), "utf8")),
    );
    expect(new Set(b.rows.map((r) => r.id)).size).toBe(100);
    expect(b.rows.filter((r) => r.accepted)).toHaveLength(100);
    expect(b.hp).toBe(b.max - b.rows.reduce((s, r) => s + r.accepted, 0));
    console.log(
      "Handoff ms",
      Math.min(...times),
      times.reduce((s, t) => s + t, 0) / 100,
      Math.max(...times),
      "HP",
      b.hp,
      "errors",
      errors,
    );
    expect(errors).toEqual([]);
  });
if (process.env.REALTIME)
  test("two real Express handoffs", async ({ page }) => {
    test.setTimeout(135000);
    const opening = Date.now();
    await page.goto(base);
    await page.getByText("Express · 51s").click();
    for (let i = 1; i <= 2; i++) {
      await page.getByLabel("Battle nickname").fill("QA" + i);
      const start = Date.now();
      await button(page, "Start Express").click();
      for (let j = 0; j < 2; j++) await page.locator(".lit").click();
      await expect(button(page, "Next player")).toBeVisible({ timeout: 56000 });
      const result = Date.now();
      await button(page, "Next player").click();
      await expect(button(page, "Start Express")).toBeVisible();
      console.log(
        i,
        "start to result",
        result - start,
        "opening to result",
        result - opening,
        "handoff",
        Date.now() - result,
      );
      expect(result - start).toBeGreaterThanOrEqual(51000);
      expect(result - start).toBeLessThan(56000);
    }
  });
