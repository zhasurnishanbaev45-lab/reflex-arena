import { test, expect } from "@playwright/test";
import jsQR from "jsqr";

test.use({ serviceWorkers: "block" });
test("the rendered QR opens the displayed challenge on the same HTTPS origin", async ({
  page,
}) => {
  // Serve the actual build through a local intercepted test origin. No deployment.
  const origin = "https://arena.example",
    base = process.env.ARENA_BASE || "/";
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith(base)) return route.abort();
    const asset =
      url.pathname === base
        ? "/index.html"
        : url.pathname.slice(base.length - 1);
    if (!/^\/[a-zA-Z0-9_./-]+$/.test(asset) || asset.includes(".."))
      return route.abort();
    await route.fulfill({ path: "dist" + asset });
  });
  await page.clock.install();
  await page.goto(origin + base);
  await page.getByText("Start game").click();
  await page.getByLabel("Nickname").fill("Echo");
  await page.getByText("Skip guide · Start now").click();
  await expect(page.locator(".canvas canvas")).toBeVisible();
  for (const title of ["Pattern Recall", "Decision Storm", "REFLEX PROFILE"]) {
    await page.clock.fastForward(33500);
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
  await page.getByText("Challenge a friend").click();
  const link = await page
    .getByLabel("Challenge link", { exact: true })
    .inputValue();
  expect(link.startsWith(origin + base + "#race=RA1.")).toBe(true);
  const pixels = await page
    .getByLabel("Challenge QR code")
    .evaluate((el: HTMLCanvasElement) => {
      const { width, height } = el;
      const rgba = el.getContext("2d")!.getImageData(0, 0, width, height).data;
      return {
        width,
        height,
        dark: Array.from({ length: width * height }, (_, i) => rgba[4 * i]),
      };
    });
  const rgba = new Uint8ClampedArray(pixels.dark.length * 4).fill(255);
  pixels.dark.forEach((v, i) => rgba.fill(v, 4 * i, 4 * i + 3));
  expect(jsQR(rgba, pixels.width, pixels.height)?.data).toBe(link);
  await page.goto(link);
  await expect(page.getByText(/Unverified ghost/)).toBeVisible();
  await expect(page.getByText(/Echo/).first()).toBeVisible();
});
