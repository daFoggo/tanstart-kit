import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
// Override E2E_PORT when something else holds 4173.
const port = process.env.E2E_PORT ?? "4173"
const baseURL = `http://localhost:${port}`

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `vp build && vp preview --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !isCI,
  },
})
