import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
const port = process.env.SITE_E2E_PORT ?? "4273"
const baseURL = `http://localhost:${port}`

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  failOnFlakyTests: isCI,
  ...(isCI ? {} : { workers: 2 }),
  retries: isCI ? 2 : 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: "on-first-retry",
    launchOptions: { args: ["--font-render-hinting=none"] },
  },
  webServer: {
    command: "vp build && node .output/server/index.mjs",
    env: { PORT: port, APP_URL: "" },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
