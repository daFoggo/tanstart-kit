import { afterEach, expect, test, vi } from "vite-plus/test"

function load(APP_URL: string, REDIS_URL = "", API_BASE_URL = "") {
  vi.stubEnv("APP_URL", APP_URL)
  vi.stubEnv("REDIS_URL", REDIS_URL)
  vi.stubEnv("API_BASE_URL", API_BASE_URL)
  return import("../env.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

test.each([
  ["http://localhost:3000", ""],
  ["https://app.test", "redis://localhost:6379"],
  ["https://app.test", "rediss://default:p@r.test:6379"],
])("accepts %s with Redis at %j", async (app, redis) => {
  await expect(load(app, redis)).resolves.toBeDefined()
})

test("drops the slash at the end of a backend URL", async () => {
  const { env } = await load("https://app.test", "", "https://api.test/v1//")
  expect(env.API_BASE_URL).toBe("https://api.test/v1")
})

test.each([
  ["http on a public host", "http://app.test", ""],
  ["another protocol for Redis", "https://app.test", "https://r.test"],
])("refuses %s", async (_name, app, redis) => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(load(app, redis)).rejects.toThrow(/./)
})
