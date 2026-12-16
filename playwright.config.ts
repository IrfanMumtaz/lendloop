// End-to-end tests (patterns/testing.md): Chromium, desktop and phone × two browser timezones,
// against the lendloop-test stack. Every test name starts with its scenario ID.
import { defineConfig, devices } from "@playwright/test";

const zones = [
  { name: "karachi", timezoneId: "Asia/Karachi" },
  { name: "new-york", timezoneId: "America/New_York" },
];
const viewports = [
  { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  { name: "phone", use: { ...devices["Pixel 7"] } },
];

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  // Signed-in specs share one fixture in the database, so tests and projects run one at a time.
  workers: 1,
  globalSetup: "./tests/e2e/global-setup.ts",
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: viewports.flatMap((v) =>
    zones.map((z) => ({ name: `${v.name}-${z.name}`, use: { ...v.use, timezoneId: z.timezoneId } })),
  ),
});
