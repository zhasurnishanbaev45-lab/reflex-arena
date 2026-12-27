import { expect, test, type Page } from "@playwright/test";
const base = process.env.ARENA_BASE || "/";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function setup(p: Page, cup: boolean, core: boolean) {
  await p.goto(base + "admin/");
  if (core) {
    await p.locator(".communityDesk summary").first().click();
    await button(p, "Create battle").click();
    await button(p, "Start battle").click();
    await expect(button(p, "Pause battle")).toBeVisible();
  }
  if (cup) {
    p.on("dialog", (d) => d.accept());
    await p.getByText("Create tournament").click();
    await p.getByLabel("Tournament name").fill("Station");
    await button(p, "Create draft").click();
    await button(p, "Open registration").click();
    await p.getByLabel("Public alias").fill("Pilot");
    await button(p, "Register player").click();
    await expect(p.locator(".desk article")).toContainText("Pilot");
    await button(p, "Start qualification").click();
    await expect(button(p, "Close qualification")).toBeVisible();
  }
}
async function ready(p: Page, mode: string, practice = false) {
  await p.goto(base);
  if (mode === "Express" || mode === "Battle") {
    await (
      mode === "Express" ? p.getByText("Express · 51s") : p.locator(".coreDoor")
    ).click();
    await p.getByLabel("Battle nickname").fill("Pilot");
    return button(p, mode === "Express" ? "Start Express" : "Attack core");
  }
  await button(p, "Start game").click();
  await p.getByLabel("Nickname").fill("Pilot");
  if (practice) await button(p, "Practice").click();
  const start = button(p, "Skip guide · Start now");
  await expect(start).toBeEnabled();
  return start;
}
const modes = ["Standard", "Express", "Battle", "Tournament"];
const playing = ".combat,.canvas canvas";
for (const [i, a] of modes.entries())
  for (const b of modes.slice(i)) {
    test("station race " + a + " vs " + b, async ({ page, context }) => {
      const other = await context.newPage(),
        desk = await context.newPage();
      await setup(desk, b === "Tournament", [a, b].includes("Battle"));
      const starts = await Promise.all([
        ready(page, a, a === "Standard" && b === "Tournament"),
        ready(other, b),
      ]);
      // Rendezvous before the native request. Otherwise one tab can remove
      // the other tab's submit button before Playwright finishes clicking it.
      let attempts = 0;
      let open!: () => void;
      const both = new Promise<void>((ok) => {
        open = ok;
      });
      await context.exposeFunction("raceGate", () => {
        if (++attempts === 2) open();
        return both;
      });
      await Promise.all(
        [page, other].map((p) =>
          p.evaluate(() => {
            const locks = navigator.locks;
            const native = locks.request.bind(locks);
            Object.defineProperty(locks, "request", {
              value: async (...args: Parameters<typeof native>) => {
                if (args[0] === "reflex-play-station-1")
                  await (
                    window as Window &
                      typeof globalThis & { raceGate: () => Promise<void> }
                  ).raceGate();
                return Reflect.apply(native, locks, args);
              },
            });
          }),
        ),
      );
      await Promise.all(starts.map((s) => s.click()));
      await expect.poll(() => attempts).toBe(2);
      const total = async () =>
        (await page.locator(playing).count()) +
        (await other.locator(playing).count());
      await expect.poll(total).toBe(1);
      await expect
        .poll(
          async () =>
            (await page.getByText(/Station busy|Station reserved/).count()) +
            (await other.getByText(/Station busy|Station reserved/).count()),
        )
        .toBeGreaterThan(0);
      expect(await total()).toBe(1);
    });
  }
test("practice blocks Express until tab destruction", async ({
  page,
  context,
}) => {
  const p = await context.newPage();
  const launch = await ready(p, "Express");
  await (await ready(page, "Standard", true)).click();
  await expect(page.locator(playing)).toBeVisible();
  await launch.click();
  await expect(p.getByText(/Station busy/)).toBeVisible();
  await page.close();
  await launch.click();
  await expect(p.locator(".combat")).toBeVisible();
});
test("live previews reconcile across displays and expire on interruption", async ({
  page,
  context,
}) => {
  const desk = await context.newPage(),
    tv = await context.newPage(),
    second = await context.newPage();
  await setup(desk, false, true);
  desk.on("dialog", (d) => d.accept("Interrupted"));
  await Promise.all(
    [tv, second].map((p) => p.goto(base + "leaderboard/?core")),
  );
  const start = await ready(page, "Battle");
  await start.click();
  for (const screen of [tv, second])
    await expect(screen.locator(".feed")).toContainText("Unconfirmed");
  await tv.reload();
  await expect(tv.locator(".feed")).toBeVisible();
  const hp = await tv.getByRole("progressbar").getAttribute("aria-valuenow");
  for (let i = 0; i < 2; i++) await page.locator(".lit").click();
  await expect(tv.locator(".feed")).toContainText("×2 combo");
  await expect(second.locator(".feed")).toContainText("×2 combo");
  expect(await tv.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    hp,
  );
  if (process.env.CORE_SHOTS) {
    for (const [width, height] of [
      [1280, 720],
      [1920, 1080],
      [2560, 1440],
      [3840, 2160],
      [390, 844],
    ]) {
      await tv.setViewportSize({ width, height });
      await tv.evaluate(() => document.fonts.ready);
      await tv.screenshot({ path: "docs/screens/34/feed" + width + ".png" });
      expect(
        await tv.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight,
        ),
      ).toBeTruthy();
    }
  }
  await button(desk, "Release interrupted session").click();
  await expect(desk.getByText(/Station busy/)).toBeVisible();
  await page.close();
  await expect(tv.locator(".feed")).toHaveCount(0);
  const next = await ready(second, "Standard");
  await next.click();
  await expect(second.getByText(/Station busy/)).toBeVisible();
  await button(desk, "Release interrupted session").click();
  await expect(tv.getByText("Turn interrupted")).toBeVisible();
  expect(await tv.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
    hp,
  );
});
test("master level and shake persist with reduced motion taking priority", async ({
  page,
}) => {
  await page.goto(base);
  await page.getByLabel("Settings").click();
  await page.getByLabel("Master volume").press("Home");
  await page.getByLabel(/Core shake/).check();
  await page.getByLabel("Reduce motion", { exact: true }).check();
  await page.reload();
  await page.getByLabel("Settings").click();
  await expect(page.getByLabel("Master volume")).toHaveValue("0");
  await expect(page.getByLabel(/Core shake/)).toBeChecked();
  await button(page, "Home").click();
  await page.locator(".coreDoor").click();
  await expect(page.locator(".still .reactor")).toHaveCSS(
    "animation-name",
    "none",
  );
});
test("failed Standard heat survives tab loss and is replayed once before Express", async ({
  page,
  context,
}) => {
  await page.clock.install();
  const other = await context.newPage();
  const express = await ready(other, "Express");
  await (await ready(page, "Standard")).click();
  await expect(page.locator(playing)).toBeVisible();
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "runs")
        throw new DOMException("Quota", "QuotaExceededError");
      return add.apply(this, args);
    };
  });
  for (const title of ["Pattern Recall", "Decision Storm", "Result unsaved"]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
  const download = page.waitForEvent("download");
  await button(page, "Emergency export · Operator only").click();
  const file = await (await download).path();
  const backup = await context.browser()!.newPage();
  try {
    await backup.goto(base + "admin/");
    await backup
      .getByLabel("Restore backup", { exact: true })
      .setInputFiles(file);
    await expect(
      backup.getByText("Local storage · 1 ranked runs"),
    ).toBeVisible();
  } finally {
    await backup.close();
  }
  await express.click();
  await expect(other.getByText(/Station busy/)).toBeVisible();
  await page.close();
  await express.click();
  await expect(other.locator(".combat")).toBeVisible();
  expect(
    await other.evaluate(() => localStorage.getItem("reflex-heat-finish-1")),
  ).toBeNull();
  const rows = await other.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const db = indexedDB.open("reflex-arena");
        db.onsuccess = () => {
          const r = db.result.transaction("runs").objectStore("runs").count();
          r.onsuccess = () => {
            resolve(r.result);
            db.result.close();
          };
        };
      }),
  );
  expect(rows).toBe(1);
});
test("preview reconciles to a verified strike, ignores late samples", async ({
  page,
  context,
}) => {
  const desk = await context.newPage(),
    tv = await context.newPage();
  await setup(desk, false, true);
  await tv.goto(base + "leaderboard/?core");
  await tv.evaluate(() => {
    const ch = new BroadcastChannel("reflex-core-preview-1");
    let count = 0;
    ch.onmessage = (e) => {
      document.body.dataset.packet = JSON.stringify(e.data);
      document.body.dataset.count = String(++count);
    };
  });
  await page.clock.install();
  await (await ready(page, "Battle")).click();
  await expect(tv.locator(".feed")).toBeVisible();
  const started = Date.now();
  for (let i = 0; i < 2; i++) await page.locator(".lit").click();
  await expect(tv.locator(".feed")).toContainText("×2 combo");
  const data = await tv.evaluate(() => ({ ...document.body.dataset }));
  console.log("Live samples", data.count, "elapsed", Date.now() - started);
  expect(+data.count!).toBeLessThanOrEqual(
    Math.ceil((Date.now() - started) / 200) + 5,
  );
  const before = Number(
    await tv.getByRole("progressbar").getAttribute("aria-valuenow"),
  );
  await page.clock.fastForward(51000);
  await expect(tv.locator(".coreBoard")).toContainText("Pilot");
  await expect(tv.locator(".feed")).toHaveCount(0);
  const after = Number(
    await tv.getByRole("progressbar").getAttribute("aria-valuenow"),
  );
  expect(after).toBeLessThan(before);
  await tv.evaluate((raw) => {
    const ch = new BroadcastChannel("reflex-core-preview-1");
    ch.postMessage({
      ...JSON.parse(raw),
      sequence: 9000,
      sent: Date.now(),
      damage: 1500,
    });
    ch.close();
  }, data.packet!);
  await expect(tv.getByText("Next player", { exact: true })).toBeVisible();
  await expect(tv.locator(".feed")).toHaveCount(0);
  expect(
    Number(await tv.getByRole("progressbar").getAttribute("aria-valuenow")),
  ).toBe(after);
});
