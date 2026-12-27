import { test, expect } from "@playwright/test";
test("failed 3.0 migration rolls back all events then upgrades exactly once", async ({
  page,
}) => {
  await page.goto("/icons/logo.svg");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open("reflex-live", 1);
        r.onupgradeneeded = () => {
          const s = r.result.createObjectStore("cups", { keyPath: "id" });
          const old = {
            schema: 1,
            name: "Legacy",
            roster: ["Alpha"],
            controls: "Mouse",
            stage: "Qualification",
            places: 4,
            limit: 1,
            qualifying: [],
            final: [],
          };
          s.add({ ...old, id: "first" });
          s.add({ ...old, id: "future", schema: 99 });
        };
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          r.result.close();
          resolve();
        };
      }),
  );
  await page.goto("/admin");
  await expect(
    page.getByText(/Tournament storage unavailable/).first(),
  ).toBeVisible();
  await page.goto("/icons/logo.svg");
  const legacy = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open("reflex-live", 1);
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction("cups", "readwrite"),
            s = tx.objectStore("cups");
          const old = s.get("first");
          s.delete("future");
          tx.oncomplete = () => {
            r.result.close();
            resolve(old.result.schema);
          };
        };
      }),
  );
  expect(legacy).toBe(1);
  await page.goto("/admin");
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await expect(page.locator(".desk article")).toHaveCount(1);
    await expect(page.locator(".desk article")).toContainText("Alpha");
  }
});
