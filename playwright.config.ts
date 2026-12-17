import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:4173/Closer/",
    trace: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run preview -- --port 4173 --strictPort",
        url: "http://127.0.0.1:4173/Closer/",
        reuseExistingServer: !process.env.CI,
      },
  projects: [
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    { name: "small-mobile", use: { viewport: { width: 320, height: 568 } } },
    { name: "landscape", use: { viewport: { width: 844, height: 390 } } },
    { name: "tablet", use: { viewport: { width: 768, height: 1024 } } },
    {
      name: "tablet-landscape",
      use: { viewport: { width: 1024, height: 768 } },
    },
    { name: "desktop", use: { viewport: { width: 1440, height: 1000 } } },
  ],
});
