import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../.env.example", import.meta.url), "utf8")
)

function load(changes: Record<string, string>) {
  for (const [name, value] of Object.entries({ ...example, ...changes })) {
    vi.stubEnv(name, value)
  }
  return import("../env.server")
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

test("a server without a provider fails here, where each request is logged", async () => {
  await expect(load({ FASTAPI_AUTH_URL: "" })).rejects.toThrow("provider")
})

test("starts without API_BASE_URL, because web never calls the backend", async () => {
  await expect(load({ API_BASE_URL: "" })).resolves.toBeDefined()
})

test("refuses two apps on Vercel without Redis", async () => {
  withDashboard(true)
  await expect(load({ VERCEL: "1", REDIS_URL: "" })).rejects.toThrow(
    "REDIS_URL"
  )
})

test("accepts web alone on Vercel without Redis", async () => {
  withDashboard(false)
  await expect(load({ VERCEL: "1", REDIS_URL: "" })).resolves.toBeDefined()
})
