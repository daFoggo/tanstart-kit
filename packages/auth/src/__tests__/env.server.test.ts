import { afterEach, expect, test, vi } from "vite-plus/test"

const valid = {
  APP_URL: "http://localhost:3000",
  SESSION_SECRET: "change-me-this-value-is-for-development-only",
  FASTAPI_AUTH_URL: "http://localhost:4100/api/v1/auth",
  KEYCLOAK_ISSUER: "",
  KEYCLOAK_CLIENT_ID: "",
  KEYCLOAK_CLIENT_SECRET: "",
}
const keycloak = {
  KEYCLOAK_ISSUER: "https://sso.test/realms/r",
  KEYCLOAK_CLIENT_ID: "web",
  KEYCLOAK_CLIENT_SECRET: "s",
}

function load(changes: Record<string, string>) {
  for (const [name, value] of Object.entries({ ...valid, ...changes })) {
    vi.stubEnv(name, value)
  }
  return import("../env.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

test.each([
  ["a password provider alone", {}],
  ["Keycloak alone", { FASTAPI_AUTH_URL: "", ...keycloak }],
  ["both providers", keycloak],
  ["no provider and no secret", { FASTAPI_AUTH_URL: "", SESSION_SECRET: "" }],
])("accepts %s", async (_name, changes) => {
  await expect(load(changes)).resolves.toBeDefined()
})

test("drops the slash at the end of the sign-in address", async () => {
  const { env } = await load({ FASTAPI_AUTH_URL: "https://api.test/auth//" })
  expect(env.FASTAPI_AUTH_URL).toBe("https://api.test/auth")
})

test.each([
  ["half a Keycloak", { ...keycloak, KEYCLOAK_CLIENT_SECRET: "" }],
  ["a short secret", { SESSION_SECRET: "short" }],
  [
    "a short secret without a provider",
    { SESSION_SECRET: "short", FASTAPI_AUTH_URL: "" },
  ],
  ["a password provider without a secret", { SESSION_SECRET: "" }],
  [
    "Keycloak without a secret",
    { ...keycloak, FASTAPI_AUTH_URL: "", SESSION_SECRET: "" },
  ],
  ["the example secret on a public host", { APP_URL: "https://app.test" }],
])("refuses %s", async (_name, changes) => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(load(changes)).rejects.toThrow(/./)
})

test("two apps on Vercel need Redis", async () => {
  const { requireRedisOnVercel } = await load({ VERCEL: "1", REDIS_URL: "" })
  expect(requireRedisOnVercel).toThrow("REDIS_URL")
})

test("without a provider, Vercel needs no Redis", async () => {
  const { requireRedisOnVercel } = await load({
    VERCEL: "1",
    REDIS_URL: "",
    FASTAPI_AUTH_URL: "",
  })
  expect(requireRedisOnVercel).not.toThrow()
})

test.each([
  { VERCEL: "1", REDIS_URL: "rediss://r.test:6379" },
  { VERCEL: "", REDIS_URL: "" },
])("two apps may run with %j", async (changes) => {
  const { requireRedisOnVercel } = await load(changes)
  expect(requireRedisOnVercel).not.toThrow()
})
