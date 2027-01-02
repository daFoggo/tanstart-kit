import { defineConfig, devices } from "@playwright/test"

import { originOf, ports } from "./e2e/helpers/ports"

const isCI = !!process.env.CI
const baseURL = originOf("web")
const backendURL = `${originOf("backend")}/api/v1`
const dashboardOrigin = originOf("dashboard")
const brokenOrigin = originOf("brokenWeb")
const brokenDashboardOrigin = originOf("brokenDashboard")

const isRedis = !!process.env.E2E_REDIS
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
  env: { PORT: String(ports.secondWeb), ...app },
  url: originOf("secondWeb"),
  reuseExistingServer: false,
}
const appWithSwitches = {
  command:
    "vp build --config e2e/broken/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  env: {
    ...app,
    PORT: String(ports.brokenWeb),
    APP_URL: brokenOrigin,
    DASHBOARD_ORIGIN: brokenDashboardOrigin,
  },
  url: brokenOrigin,
  reuseExistingServer: false,
}
const dashboardWithSwitches = {
  command:
    "vp build --config ../web/e2e/broken/dashboard/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  cwd: "../dashboard",
  env: {
    ...app,
    PORT: String(ports.brokenDashboard),
    APP_URL: brokenOrigin,
    WEB_ORIGIN: brokenOrigin,
  },
  url: `${brokenDashboardOrigin}/dashboard`,
  reuseExistingServer: false,
}
const noIntegration = Object.fromEntries(
  [
    "API_BASE_URL",
    "FASTAPI_AUTH_URL",
    "KEYCLOAK_ISSUER",
    "KEYCLOAK_CLIENT_ID",
    "KEYCLOAK_CLIENT_SECRET",
    "REDIS_URL",
    "SESSION_SECRET",
    "VERCEL",
    "WEB_ORIGIN",
  ].map((name) => [name, ""])
)
const bareOrigin = originOf("bareWeb")
const bareWeb = {
  command: "node .output/server/index.mjs 2> .output/bare.log",
  env: { ...noIntegration, PORT: String(ports.bareWeb), APP_URL: bareOrigin },
  url: bareOrigin,
  reuseExistingServer: false,
}
const bareDashboard = {
  command: "node .output/server/index.mjs",
  cwd: "../dashboard",
  env: {
    ...noIntegration,
    PORT: String(ports.bareDashboard),
    APP_URL: bareOrigin,
  },
  port: ports.bareDashboard,
  reuseExistingServer: false,
}
const lostDashboard = {
  command: "node .output/server/index.mjs",
  cwd: "../dashboard",
  env: {
    ...noIntegration,
    PORT: String(ports.lostDashboard),
    APP_URL: baseURL,
  },
  port: ports.lostDashboard,
  reuseExistingServer: false,
}
const appWithoutSecret = {
  command: "node .output/server/index.mjs",
  env: {
    ...app,
    PORT: String(ports.webWithoutSecret),
    SESSION_SECRET: "short",
  },
  port: ports.webWithoutSecret,
  reuseExistingServer: false,
}

const inWebKit = ["leave-early.spec.ts", "submit-once.spec.ts"]

export default defineConfig({
  testDir: "./e2e",
  testMatch: isRedis ? "redis.spec.ts" : "*.spec.ts",
  testIgnore: isRedis
    ? []
    : [
        "redis.spec.ts",
        ...inWebKit,
        ...(process.env.E2E_KEYCLOAK ? [] : ["keycloak*.spec.ts"]),
      ],
  fullyParallel: true,
  forbidOnly: isCI,
  failOnFlakyTests: isCI,
  ...(isCI ? {} : { workers: 2 }),
  retries: isCI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { args: ["--font-render-hinting=none"] },
      },
    },
    ...(isRedis
      ? []
      : [
          {
            name: "webkit",
            testMatch: inWebKit,
            testIgnore: [],
            use: { ...devices["Desktop Safari"] },
          },
        ]),
  ],
  webServer: [
    {
      command: "node scripts/fake-backend.ts",
      env: { FAKE_BACKEND_PORT: String(ports.backend), ...keycloak },
      port: ports.backend,
      reuseExistingServer: false,
    },
    {
      command: "vp build && node .output/server/index.mjs",
      env: {
        PORT: String(ports.web),
        DASHBOARD_ORIGIN: dashboardOrigin,
        ...app,
      },
      url: baseURL,
      reuseExistingServer: false,
    },
    {
      // why: the normal build is what e2e/probe.spec.ts searches for the test pages, and it removes .output first, https://nitro.build/config#output
      command:
        "vp build && vp build --config e2e/vite.config.ts && node .output/e2e/server/index.mjs 2> .output/error.log",
      cwd: "../dashboard",
      env: { PORT: String(ports.dashboard), WEB_ORIGIN: baseURL, ...app },
      url: `${dashboardOrigin}/dashboard`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    ...(isRedis
      ? [secondServer]
      : [
          appWithSwitches,
          dashboardWithSwitches,
          appWithoutSecret,
          bareWeb,
          bareDashboard,
          lostDashboard,
        ]),
  ],
})
