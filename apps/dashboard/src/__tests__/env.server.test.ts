import { afterEach, expect, test, vi } from "vite-plus/test"

const web = "http://localhost:3000"
const redis = "rediss://r.test:6379"

function load(changes: Record<string, string>) {
  const all = {
    APP_URL: web,
    API_BASE_URL: "http://localhost:4100/api/v1",
    SESSION_SECRET: "change-me-this-value-is-for-development-only",
    FASTAPI_AUTH_URL: "http://localhost:4100/api/v1/auth",
    KEYCLOAK_ISSUER: "",
    KEYCLOAK_CLIENT_ID: "",
    KEYCLOAK_CLIENT_SECRET: "",
    REDIS_URL: "",
    WEB_ORIGIN: "",
    VERCEL: "",
    ...changes,
  }
  for (const [name, value] of Object.entries(all)) vi.stubEnv(name, value)
  return import("../env.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

test("starts with APP_URL alone, on Vercel too", async () => {
  const nothing = {
    API_BASE_URL: "",
    SESSION_SECRET: "",
    FASTAPI_AUTH_URL: "",
    VERCEL: "1",
  }
  await expect(load(nothing)).resolves.toBeDefined()
})

test.each([
  ["neither web nor Redis", {}, "WEB_ORIGIN"],
  ["Vercel without Redis", { VERCEL: "1", WEB_ORIGIN: web }, "REDIS_URL"],
])("refuses %s", async (_name, changes, text) => {
  await expect(load(changes)).rejects.toThrow(text)
})

test.each([
  ["web on one server", { WEB_ORIGIN: web }],
  ["Redis alone", { REDIS_URL: redis }],
  ["Redis on Vercel", { VERCEL: "1", REDIS_URL: redis }],
  ["no backend", { WEB_ORIGIN: web, API_BASE_URL: "" }],
])("accepts %s", async (_name, changes) => {
  await expect(load(changes)).resolves.toBeDefined()
})
