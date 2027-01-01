import { defineConfig, devices } from "@playwright/test";

const localURL = "http://127.0.0.1:4185/dracarys/";
const baseURL = process.env.E2E_BASE_URL ?? localURL;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "line",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    launchOptions: {
      args: ["--mute-audio"],
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4185 --strictPort",
        url: localURL,
        reuseExistingServer: false,
        timeout: 30_000,
      },
});
