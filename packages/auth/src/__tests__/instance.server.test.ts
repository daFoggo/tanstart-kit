import { afterEach, expect, test, vi } from "vite-plus/test"

const password = { FASTAPI_AUTH_URL: "http://localhost:4100/api/v1/auth" }
const keycloak = {
  KEYCLOAK_ISSUER: "https://sso.test/realms/r",
  KEYCLOAK_CLIENT_ID: "web",
  KEYCLOAK_CLIENT_SECRET: "s",
}

function load(changes: Record<string, string>) {
  const all = {
    APP_URL: "http://localhost:3000",
    SESSION_SECRET: "change-me-this-value-is-for-development-only",
    REDIS_URL: "",
    WEB_ORIGIN: "",
    FASTAPI_AUTH_URL: "",
    KEYCLOAK_ISSUER: "",
    KEYCLOAK_CLIENT_ID: "",
    KEYCLOAK_CLIENT_SECRET: "",
    ...changes,
  }
  for (const [name, value] of Object.entries(all)) vi.stubEnv(name, value)
  return import("../instance.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

test("refuses to work without a provider, and says where to look", async () => {
  await expect(load({})).rejects.toThrow("apps/web/.env.example")
})

test.each([
  ["a password provider alone", password, ["password"]],
  ["Keycloak alone", keycloak, ["keycloak"]],
  ["both providers", { ...password, ...keycloak }, ["password", "keycloak"]],
])("accepts %s", async (_name, changes, ids) => {
  const { auth } = await load(changes)
  expect(auth.options().map(({ id }) => id)).toEqual(ids)
})
