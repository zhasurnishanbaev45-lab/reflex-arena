import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import type { AddressInfo } from "node:net";

test("worker upgrade waits for old clients and preserves settings, recordings and cached assets", async ({
  context,
  page,
}) => {
  test.setTimeout(60000);
  const old = resolve(
    process.env.BASELINE_DIR || ".checkpoints/3-baseline/dist",
  );
  const current = resolve("dist");
  const prior = existsSync(old + "/sw.js") ? old : current;
  console.log(
    prior === current
      ? "Testing consecutive builds with 3.0 fixture"
      : process.env.BASELINE_DIR
        ? "Testing supplied production fixture"
        : "Testing stored 2.2 production fixture",
  );
  let updated = false;
  const server = createServer((req, res) => {
    const root = updated ? current : prior;
    const path = new URL(req.url!, "http://localhost").pathname;
    const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (
      !file.startsWith(root + sep) ||
      !existsSync(file) ||
      (path.endsWith("/") && path !== "/")
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    const mime: Record<string, string> = {
      ".js": "application/javascript",
      ".html": "text/html",
      ".css": "text/css",
      ".woff2": "font/woff2",
      ".svg": "image/svg+xml",
      ".webmanifest": "application/manifest+json",
    };
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    if (!updated && prior === current && path === "/sw.js")
      res.end(
        readFileSync(file, "utf8").replace(
          /[0-9a-f-]{36}/,
          "00000000-0000-0000-0000-000000000000",
        ),
      );
    else res.end(readFileSync(file));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const url = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  try {
    await page.clock.install();
    await page.goto(url);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.getByLabel("Settings").click();
    await page.getByLabel("Music volume").press("End");
    await page.getByRole("button", { name: "Home", exact: true }).click();
    await page.getByText("Start game").click();
    await page.getByLabel("Nickname").fill("MigrationQA");
    await page.getByText("Continue").click();
    await page.getByText("Begin countdown").click();
    await expect(page.locator(".canvas canvas")).toBeVisible();
    for (const label of [/Pattern Recall/, /Decision Storm/, /Rank #1/]) {
      await page.clock.fastForward(33500);
      await expect(page.getByText(label)).toBeVisible();
    }
    const state = () => {
      return new Promise((resolve) => {
        const open = indexedDB.open("reflex-arena");
        open.onsuccess = () => {
          const read = open.result
            .transaction("runs")
            .objectStore("runs")
            .getAll();
          read.onsuccess = () => {
            resolve({
              rows: read.result,
              prefs: localStorage.getItem("settings"),
            });
            open.result.close();
          };
        };
      });
    };
    const events = () =>
      Promise.all(
        [
          ["reflex-community-1", "events"],
          ["reflex-live", "cups"],
        ].map(
          ([name, table]) =>
            new Promise((resolve, reject) => {
              const db = indexedDB.open(name);
              db.onsuccess = () => {
                const read = db.result
                  .transaction(table)
                  .objectStore(table)
                  .getAll();
                read.onsuccess = () => {
                  resolve(read.result);
                  db.result.close();
                };
                read.onerror = () => reject(read.error);
              };
            }),
        ),
      );
    if (process.env.MIGRATE33) {
      await page.goto(url + "/admin/");
      await page.locator(".communityDesk summary").first().click();
      await page.getByText("Create battle", { exact: true }).click();
      await page.getByText("Start battle", { exact: true }).click();
      await expect(
        page.getByText("Pause battle", { exact: true }),
      ).toBeVisible();
      await page.getByText("Create tournament").click();
      await page.getByLabel("Tournament name").fill("MigrationCup");
      await page.getByText("Create draft", { exact: true }).click();
      await expect(
        page.getByText("Open registration", { exact: true }),
      ).toBeVisible();
      await page.goto(url);
      await page.locator(".coreDoor").click();
      await page.getByLabel("Battle nickname").fill("Legacy");
      await page.getByText("Attack core", { exact: true }).click();
      await expect(page.locator(".combat")).toBeVisible();
      for (const ms of [2800, 1500]) {
        await page.clock.fastForward(ms);
        await page.locator(".lit").click();
      }
      await page.clock.fastForward(47000);
      await expect(
        page.getByText("Next player", { exact: true }),
      ).toBeVisible();
    }
    const saved = process.env.MIGRATE33
      ? await page.evaluate(events)
      : undefined;
    const before = await page.evaluate(state);
    updated = true;
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await page.waitForFunction(
      async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
    );
    expect((await page.evaluate(() => caches.keys())).length).toBe(2);
    await page.goto("about:blank");
    await expect
      .poll(async () => {
        const probe = await context.newPage();
        try {
          await probe.goto(url);
          return await probe.evaluate(async () => (await caches.keys()).length);
        } finally {
          await probe.close();
        }
      })
      .toBe(1);
    await context.setOffline(true);
    await page.goto(url);
    await expect(page.getByText("Open challenge")).toBeVisible();
    await expect(page.getByText(/Beat MigrationQA/)).toBeVisible();
    expect(await page.evaluate(state)).toEqual(before);
    if (saved) {
      expect(await page.evaluate(events)).toEqual(saved);
      await page.goto(url + "/leaderboard/?core");
      await expect(page.locator(".coreBoard")).toContainText("Legacy");
    }
    expect(
      await page.evaluate(async () => {
        const [key] = await caches.keys();
        const entries = await (await caches.open(key)).keys();
        return Promise.all(
          entries
            .filter((r) => /\.(woff2|wav|mp3)$/.test(r.url))
            .map(
              async (r) =>
                (await (await fetch(r.url)).arrayBuffer()).byteLength || null,
            ),
        );
      }),
    ).toEqual(Array(13).fill(expect.any(Number)));
  } finally {
    server.close();
  }
});
