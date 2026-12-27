import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const width of [192, 512]) {
  await page.setViewportSize({ width, height: width });
  await page.setContent(
    '<body style="background:#050c1d;display:grid;place-items:center;margin:0;height:100vh"><div style="width:78%">' +
      readFileSync("public/icons/logo.svg") +
      "</div></body>",
  );
  await page.screenshot({ path: "public/icons/" + width + ".png" });
}
await browser.close();
