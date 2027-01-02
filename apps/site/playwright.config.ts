import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
const port = process.env.SITE_E2E_PORT ?? "4273"
const baseURL = `http://localhost:${port}`

// why: the Vercel project of web has such variables, and this app must not use them, https://vercel.com/docs/environment-variables
const ofAnotherApp = {
  API_BASE_URL: "http://backend.invalid",
  FASTAPI_AUTH_URL: "http://backend.invalid/auth",
  KEYCLOAK_CLIENT_ID: "other",
  KEYCLOAK_CLIENT_SECRET: "other",
  KEYCLOAK_ISSUER: "http://keycloak.invalid/realms/other",
  REDIS_URL: "redis://redis.invalid:6379",
  SESSION_SECRET: "the-secret-of-another-app-the-secret-of-another-app",
  WEB_ORIGIN: "http://web.invalid",
}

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
    env: { ...ofAnotherApp, PORT: port, APP_URL: "" },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
