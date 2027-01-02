import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../.env.example", import.meta.url), "utf8")
)

const unset = {
  API_BASE_URL: "",
  FASTAPI_AUTH_URL: "",
  KEYCLOAK_ISSUER: "",
  KEYCLOAK_CLIENT_ID: "",
  KEYCLOAK_CLIENT_SECRET: "",
  REDIS_URL: "",
  SESSION_SECRET: "",
  VERCEL: "",
  WEB_ORIGIN: "",
}

function load(changes: Record<string, string>) {
  const all = { ...unset, ...example, ...changes }
  for (const [name, value] of Object.entries(all)) {
    vi.stubEnv(name, value)
  }
  return import("../env.server")
}

const provider = {
  FASTAPI_AUTH_URL: "http://localhost:4100/api/v1/auth",
  SESSION_SECRET: "change-me-this-value-is-for-development-only",
}

function withDashboard(hasDashboard: boolean) {
  vi.doMock("@/lib/dashboard", () => ({ hasDashboard }))
}

afterEach(() => {
  vi.doUnmock("@/lib/dashboard")
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

test("accepts the example file", async () => {
  await expect(load({})).resolves.toBeDefined()
})

test("starts with APP_URL alone, also with a dashboard on Vercel", async () => {
  withDashboard(true)
  await expect(load({ VERCEL: "1" })).resolves.toBeDefined()
})

test("starts without API_BASE_URL, because web never calls the backend", async () => {
  await expect(load(provider)).resolves.toBeDefined()
})

test("refuses two apps on Vercel without Redis", async () => {
  withDashboard(true)
  await expect(
    load({ ...provider, VERCEL: "1", REDIS_URL: "" })
  ).rejects.toThrow("REDIS_URL")
})

test("accepts web alone on Vercel without Redis", async () => {
  withDashboard(false)
  await expect(
    load({ ...provider, VERCEL: "1", REDIS_URL: "" })
  ).resolves.toBeDefined()
})
