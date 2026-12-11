import { defineConfig, devices } from "@playwright/test";

// E2E runs against an explicit demo-mode workspace (seeded local data), so the
// suite exercises the full UI without needing a seeded production database.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: 1,
  reporter: "list",
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_DEMO_MODE: "true",
      SESSION_SECRET: "e2e-only-secret-e2e-only-secret-123456",
      DATABASE_URL: "file:./e2e.db",
      SITE_URL: "http://localhost:3000",
    },
  },
});
