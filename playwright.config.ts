import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30000,
  workers: 1,
  use: {
    actionTimeout: 6000,
    baseURL: "http://localhost:4173",
    channel: process.env.WEBKIT ? undefined : "chrome",
  },
  projects: [
    {
      name: process.env.WEBKIT ? "webkit" : "chrome",
      use: { browserName: process.env.WEBKIT ? "webkit" : "chromium" },
    },
  ],
  webServer: {
    reuseExistingServer: true,
    command: "npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
  },
});
