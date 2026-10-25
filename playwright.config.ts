import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E Regression Test Suite Configuration
 * Valencia Relocation & Dual-Mode Housing Command Center
 */
export default defineConfig({
  testDir: "./e2e",
  testIgnore: "**/command_palette.spec.ts",
  globalSetup: "./e2e/server.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${process.env.E2E_PORT ?? 3000}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: ["**/command_palette.spec.ts", "**/mobile_offline.spec.ts", "**/transit_checkin_offline.spec.ts"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "mobile-chromium",
      testMatch: ["**/mobile_offline.spec.ts", "**/overnight_stays.spec.ts", "**/transit_checkin_offline.spec.ts"],
      use: { ...devices["iPhone 13"], browserName: "chromium" },
    },
  ],
});
