import { test, expect } from "@playwright/test";
import {
  createBattle,
  change,
  restoreBattle,
  wavesFor,
} from "../../src/community/model";
import { readFileSync } from "node:fs";
const base = process.env.ARENA_BASE || "/";
test("supervised offline review, forged backup, duplicate approval and TV rejoin", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  const b = change(
    createBattle({
      id: "fixture",
      name: "Fixture",
      expected: 10,
      created: 1,
      max: 7000,
      policy: "Automatic",
    }),
    { type: "start", at: 1 },
  );
  const j = change(b, { type: "join", id: "trial", name: "Runner", at: 2 });
  const held = change(j, {
    type: "finish",
    id: "trial",
    at: 51002,
    trace: wavesFor(j.seat!)
      .slice(0, 9)
      .map((w) => [w.ready + 25, w.order[0], "mouse"]),
  });
  const tv = await context.newPage();
  await tv.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", {
      get() {
        document.documentElement.dataset.audio = "opened";
        return undefined;
      },
    });
  });
  page.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? "QA observed" : undefined),
  );
  await page.goto(base + "admin/");
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.getByLabel("Booth PIN").fill("193671");
  await page.getByText("Enable supervised booth").click();
  await page.getByText("Lock controls").click();
  await expect(page.locator(".communityDesk")).toHaveCount(0);
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel("PIN").fill("193671");
  await page.getByText("Unlock").click();
  await page.locator(".communityDesk summary").first().click();
  await page.getByText("Battle archives & restore").click();
  const upload = (value: unknown) =>
    page
      .getByLabel("Restore battle")
      .setInputFiles({
        name: "QA.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(value)),
      });
  await upload({ ...held, hp: 0 });
  await expect(page.getByText(/does not match journal/)).toBeVisible();
  await upload(held);
  await expect(page.getByText(/Runner · Pending/)).toBeVisible();
  await tv.goto(base + "leaderboard/?core");
  await expect(tv.locator(".hp")).toHaveAttribute("aria-valuenow", "7000");
  await expect(tv.getByRole("button")).toHaveCount(0);
  await expect(tv.locator("html")).not.toHaveAttribute("data-audio", "opened");
  await tv.close();
  await page
    .getByRole("button", { name: "approve", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(page.getByText(/Runner · Approved/)).toBeVisible();
  const next = await context.newPage();
  await next.goto(base + "leaderboard/?core");
  await expect(next.locator(".hp")).toHaveAttribute(
    "aria-valuenow",
    String(7000 - held.rows[0].damage),
  );
  await expect(next.locator(".coreBoard")).toContainText("Runner");
  const file = page.waitForEvent("download");
  await page.getByText("Export · Fixture").click();
  const restored = restoreBattle(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  );
  expect(restored.journal.filter((a) => a.type === "approve")).toHaveLength(1);
  expect(restored.rows[0].accepted).toBe(held.rows[0].damage);
});
