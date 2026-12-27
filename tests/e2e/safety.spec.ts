import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
test("supervised booth locks across tabs and after idle", async ({
  page,
  context,
}) => {
  await page.clock.install();
  page.on("dialog", (d) => d.accept());
  await page.goto("/admin");
  await page.getByLabel("Booth PIN").fill("708216");
  await click(page, "Enable supervised booth");
  await click(page, "Lock controls");
  await expect(page.getByText("Create tournament")).toHaveCount(0);
  await page.getByLabel("PIN").fill("0000");
  await click(page, "Unlock");
  await expect(page.getByText("Operator PIN")).toBeVisible();
  await page.getByLabel("PIN").fill("708216");
  await click(page, "Unlock");
  await expect(page.getByText("Lock controls")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "708216",
  );
  await page.clock.fastForward(121000);
  await expect(page.getByText("Operator PIN")).toBeVisible();
  const tab = await context.newPage();
  for (const path of ["/", "/admin", "/leaderboard"]) {
    await tab.goto(path);
    await expect(tab.getByText("Clear all competition data")).toHaveCount(0);
  }
});
for (const recovery of ["reload", "emergency", "retry"])
  test(
    "failed commit keeps station reserved through " + recovery,
    async ({ page, context }) => {
      test.setTimeout(60000);
      const desk = await context.newPage();
      desk.on("dialog", (d) => d.accept());
      await desk.goto("/admin");
      await desk.getByText("Create tournament").click();
      await desk.getByLabel("Tournament name").fill("Safety");
      await click(desk, "Create draft");
      await click(desk, "Open registration");
      await desk.getByLabel("Public alias").fill("Sky");
      await click(desk, "Register player");
      await expect(desk.locator(".desk article")).toContainText("Sky");
      await click(desk, "Start qualification");
      await expect(desk.getByText("Close qualification")).toBeVisible();
      await page.clock.install();
      await page.bringToFront();
      await page.goto("/");
      await click(page, "Start game");
      await page.getByLabel("Nickname").fill("Sky");
      await click(page, "Skip guide · Start now");
      await expect(page.locator(".canvas canvas")).toBeVisible();
      await page.evaluate(() => {
        const put = IDBObjectStore.prototype.put;
        let count = 0;
        IDBObjectStore.prototype.put = function (...args) {
          if (this.name === "cups") {
            if (++count === 1) {
              throw new DOMException("Quota", "QuotaExceededError");
            }
            if (count === 2) this.transaction.abort();
          }
          return put.apply(this, args);
        };
      });
      for (const title of [
        "Pattern Recall",
        "Decision Storm",
        "Result unsaved",
      ]) {
        await page.clock.fastForward(33500);
        await expect(page.getByText(title, { exact: true })).toBeVisible();
      }
      await click(page, "Retry save");
      await expect(page.getByText("Result unsaved")).toBeVisible();
      await expect(desk.getByText(/Release station/)).toBeVisible();
      if (recovery === "reload") await page.reload();
      if (recovery === "emergency") {
        const file = page.waitForEvent("download");
        await click(page, "Emergency export · Operator only");
        const path = await (await file).path();
        const exported = JSON.parse(readFileSync(path, "utf8"));
        expect(exported.result.seed).toBeUndefined();
        expect(exported.result.competition).toBeUndefined();
        const field = desk.getByLabel("Review emergency result");
        await field.setInputFiles({
          name: "invalid.json",
          mimeType: "application/json",
          buffer: Buffer.from(JSON.stringify({ ...exported, cup: "other" })),
        });
        await expect(desk.getByText("Wrong reservation")).toBeVisible();
        await field.setInputFiles(path);
      }
      if (recovery === "retry") {
        await desk.evaluate(
          () =>
            new Promise<void>((resolve) => {
              const req = indexedDB.open("reflex-live");
              req.onsuccess = () => {
                const tx = req.result.transaction("cups", "readwrite");
                const store = tx.objectStore("cups");
                function renew() {
                  store.count().onsuccess = () => {
                    if (!document.body.dataset.release) renew();
                  };
                }
                renew();
                tx.oncomplete = () => req.result.close();
                resolve();
              };
            }),
        );
        await click(page, "Retry save");
        await expect(page.getByText("Saving result…")).toBeVisible();
        await desk.evaluate(() => {
          document.body.dataset.release = "yes";
        });
        await expect(page.getByText(/Player Rank #1/)).toBeVisible();
      }
      await expect(desk.getByText("Close qualification")).toBeVisible();
      await expect(desk.locator(".desk article")).toContainText("1/2");
    },
  );
test("simultaneous start requests admit exactly one station owner", async ({
  page,
  context,
}) => {
  const desk = await context.newPage();
  desk.on("dialog", (d) => d.accept());
  await desk.goto("/admin");
  await desk.getByText("Create tournament").click();
  await desk.getByLabel("Tournament name").fill("Concurrent");
  await desk.getByLabel("Qualification attempts").fill("1");
  await click(desk, "Create draft");
  await click(desk, "Open registration");
  await desk.getByLabel("Public alias").fill("Sky");
  await click(desk, "Register player");
  await expect(desk.locator(".desk article")).toContainText("Sky");
  await click(desk, "Start qualification");
  await expect(desk.getByText("Close qualification")).toBeVisible();
  const players = [page, await context.newPage()];
  await Promise.all(
    players.map(async (p) => {
      await p.goto("/");
      await click(p, "Start game");
      await p.getByLabel("Nickname").fill("Sky");
      await expect(p.getByText(/1 attempts left/)).toBeVisible();
    }),
  );
  await Promise.all(players.map((p) => click(p, "Skip guide · Start now")));
  await expect(desk.getByText(/Release station/)).toBeVisible();
  await expect
    .poll(async () =>
      Promise.all(
        players.map(async (p) =>
          (await p.locator(".canvas canvas").count())
            ? "playing"
            : (await p.getByRole("alert").count())
              ? "denied"
              : "pending",
        ),
      ).then((r) => r.sort()),
    )
    .toEqual(["denied", "playing"]);
});
