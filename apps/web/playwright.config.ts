import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
// why: the Keycloak realm accepts redirects to 4173 only
const port = process.env.E2E_PORT ?? "4173"
const baseURL = `http://localhost:${port}`
const backendPort = "4174"
const backendURL = `http://localhost:${backendPort}/api/v1`

const keycloak: Record<string, string> = process.env.E2E_KEYCLOAK
  ? {
      KEYCLOAK_ISSUER: "http://localhost:8080/realms/tanstart",
      KEYCLOAK_CLIENT_ID: "web",
      KEYCLOAK_CLIENT_SECRET: "development-only",
    }
  : {}

export default defineConfig({
  testDir: "./e2e",
  testIgnore: process.env.E2E_KEYCLOAK ? [] : "keycloak.spec.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node scripts/fake-backend.ts",
      env: { FAKE_BACKEND_PORT: backendPort, ...keycloak },
      port: Number(backendPort),
      reuseExistingServer: false,
    },
    {
      command: "vp build && node .output/server/index.mjs",
      env: {
        PORT: port,
        APP_URL: baseURL,
        SESSION_SECRET: "end-to-end-tests-only-end-to-end-tests-only",
        API_BASE_URL: backendURL,
        FASTAPI_AUTH_URL: `${backendURL}/auth`,
        ...keycloak,
      },
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
})
