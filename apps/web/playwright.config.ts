import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
const port = process.env.E2E_PORT ?? "4173"
const baseURL = `http://localhost:${port}`
const backendPort = "4174"
const backendURL = `http://localhost:${backendPort}/api/v1`

const dashboardPort = "4183"
const dashboardOrigin = `http://localhost:${dashboardPort}`
const brokenDashboardPort = "4186"
const brokenDashboardOrigin = `http://localhost:${brokenDashboardPort}`

const isRedis = !!process.env.E2E_REDIS
const secondPort = "4175"
const realm = isRedis ? "tanstart-once" : "tanstart"
const keycloak: Record<string, string> =
  process.env.E2E_KEYCLOAK || isRedis
    ? {
        KEYCLOAK_ISSUER: `http://localhost:8080/realms/${realm}`,
        KEYCLOAK_CLIENT_ID: "web",
        KEYCLOAK_CLIENT_SECRET: "development-only",
      }
    : {}

const app = {
  APP_URL: baseURL,
  SESSION_SECRET: "end-to-end-tests-only-end-to-end-tests-only",
  API_BASE_URL: backendURL,
  FASTAPI_AUTH_URL: `${backendURL}/auth`,
  ...keycloak,
  REDIS_URL: isRedis ? "redis://localhost:6379" : "",
}
const secondServer = {
  command: "node .output/server/index.mjs",
  env: { PORT: secondPort, ...app },
  url: `http://localhost:${secondPort}`,
  reuseExistingServer: false,
}
const appWithSwitches = {
  command:
    "vp build --config e2e/broken/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  env: {
    ...app,
    PORT: "4176",
    APP_URL: "http://localhost:4176",
    DASHBOARD_ORIGIN: brokenDashboardOrigin,
  },
  url: "http://localhost:4176",
  reuseExistingServer: false,
}
const dashboardWithSwitches = {
  command:
    "vp build --config ../web/e2e/broken/dashboard/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  cwd: "../dashboard",
  env: {
    ...app,
    PORT: brokenDashboardPort,
    APP_URL: "http://localhost:4176",
    WEB_ORIGIN: "http://localhost:4176",
  },
  url: `${brokenDashboardOrigin}/dashboard`,
  reuseExistingServer: false,
}
const appWithoutSecret = {
  command: "node .output/server/index.mjs",
  env: { ...app, PORT: "4177", SESSION_SECRET: "short" },
  port: 4177,
  reuseExistingServer: false,
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: isRedis ? "redis.spec.ts" : "*.spec.ts",
  testIgnore: isRedis
    ? []
    : [
        "redis.spec.ts",
        ...(process.env.E2E_KEYCLOAK ? [] : ["keycloak*.spec.ts"]),
      ],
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
      env: { PORT: port, DASHBOARD_ORIGIN: dashboardOrigin, ...app },
      url: baseURL,
      reuseExistingServer: false,
    },
    {
      command: "vp build && node .output/server/index.mjs 2> .output/error.log",
      cwd: "../dashboard",
      env: { PORT: dashboardPort, WEB_ORIGIN: baseURL, ...app },
      url: `${dashboardOrigin}/dashboard`,
      reuseExistingServer: false,
    },
    ...(isRedis
      ? [secondServer]
      : [appWithSwitches, dashboardWithSwitches, appWithoutSecret]),
  ],
})
