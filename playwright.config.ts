import { defineConfig } from "@playwright/test";
const engine = process.env.FIREFOX
  ? "firefox"
  : process.env.WEBKIT
    ? "webkit"
    : "chromium";
const port = process.env.ARENA_BASE
  ? 4282
  : process.env.FIREFOX
    ? 4293
    : process.env.WEBKIT
      ? 4294
      : 4291;
const server = "http://localhost:" + port;
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30000,
  workers: 1,
  use: {
    actionTimeout: 6000,
    baseURL: server,
    channel: engine === "chromium" ? "chrome" : undefined,
  },
  projects: [
    {
      name: engine === "chromium" ? "chrome" : engine,
      use: { browserName: engine },
    },
  ],
  webServer: {
    reuseExistingServer: false,
    command: "npm run preview -- --port " + port + " --strictPort",
    url: server + (process.env.ARENA_BASE || "/"),
  },
});
