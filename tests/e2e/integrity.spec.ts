import { expect, test } from "@playwright/test";
import { create, seedFor, transition, type Cup } from "../../src/event/model";
import { Engine } from "../../src/game/engine";
import { median, overall, sum } from "../../src/scoring";

// Synthetic QA event lives only inside an isolated Playwright context.
function tiedEvent() {
  let c = create({
    id: "qa-tie",
    name: "QA tie",
    controls: "Mouse",
    places: 1,
    limit: 1,
  });
  const advance = () => {
    c = transition(c, { type: "advance", from: c.stage });
  };
  advance();
  for (const name of ["Alpha", "Bravo"])
    c = transition(c, { type: "register", name });
  advance();
  const seed = seedFor(c);
  for (const name of c.roster) {
    const e = new Engine(seed, 0, 3, "v3");
    for (let i = 0; i < 8; i++) {
      const t = 3000 + i * 930 + 200;
      e.tick(t);
      e.hit(e.targets[0].x, e.targets[0].y, t);
    }
    for (const end of [33000, 66000, 99000]) e.tick(end);
    c = transition(c, { type: "reserve", name, id: name, seed });
    c = transition(c, {
      type: "finish",
      result: {
        id: name,
        name,
        seed,
        competition: seed,
        controls: c.controls,
        complete: true,
        version: "v3",
        scoringVersion: "v3",
        time: 1,
        stats: e.stats,
        timeline: e.timeline,
        events: e.events,
        points: e.points,
        total: sum(e.points),
        median: median(e.stats[0].times),
        accuracy: overall(e.stats),
      },
    });
  }
  advance();
  return c;
}
test("desk rejects forged or duplicate finishes and promotes a tied qualifier after disqualification", async ({
  page,
}) => {
  const cup = tiedEvent();
  page.on("dialog", (d) => d.accept("QA ruling"));
  await page.goto("/admin");
  await page.getByText(/Event history/).click();
  const upload = (value: Cup) =>
    page.getByLabel("Restore tournament").setInputFiles({
      name: "fixture.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(value)),
    });
  const forged = structuredClone(cup);
  forged.qualifying[0].events![0][1] = -1;
  await upload(forged);
  await expect(page.getByText("Incompatible result.")).toBeVisible();
  const duplicate = structuredClone(cup);
  duplicate.journal.push(duplicate.journal.find((a) => a.type === "finish")!);
  await upload(duplicate);
  await expect(
    page.getByText("Backup does not match tournament history."),
  ).toBeVisible();
  await upload(cup);
  await expect(page.locator(".lineup")).toContainText("Alpha");
  await expect(page.getByText(/FLAGGED · Alpha/)).toBeVisible();
  await page.getByText("Participants and decisions").click();
  await page.getByRole("button", { name: "Disqualified · Alpha" }).click();
  await expect(page.locator(".lineup")).toContainText("Bravo");
  await page.reload();
  await expect(page.locator(".lineup")).toContainText("Bravo");
});
test("provisional lineup requires reviewed qualifiers before final", async ({
  page,
}) => {
  page.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? "Observed on station" : undefined),
  );
  await page.goto("/admin");
  await page.getByText(/Event history/).click();
  await page
    .getByLabel("Restore tournament")
    .setInputFiles({
      name: "pending.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(tiedEvent())),
    });
  const start = page.getByRole("button", { name: "Start final", exact: true });
  await start.click();
  await expect(page.getByText(/Resolve pending reviews/)).toBeVisible();
  await page.getByRole("button", { name: "Reject · Alpha" }).click();
  await expect(page.locator(".lineup")).toContainText("Bravo");
  await page.getByRole("button", { name: "Approve · Bravo" }).click();
  await expect(page.getByText(/FLAGGED · Bravo.*Approved/)).toBeVisible();
  await page.reload();
  await start.click();
  await expect(
    page.getByRole("button", { name: "Complete tournament" }),
  ).toBeVisible();
});
