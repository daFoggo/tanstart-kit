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

test("refuses to start without API_BASE_URL", async () => {
  await expect(load({ API_BASE_URL: "" })).rejects.toThrow("API_BASE_URL")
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
