import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../.env.example", import.meta.url), "utf8")
)
const keycloak = {
  KEYCLOAK_ISSUER: "https://sso.test/realms/r",
  KEYCLOAK_CLIENT_ID: "web",
  KEYCLOAK_CLIENT_SECRET: "s",
}

function load(changes: Record<string, string>) {
  for (const [name, value] of Object.entries({ ...example, ...changes })) {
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
  ["the example file", {}],
  ["Keycloak alone", { FASTAPI_AUTH_URL: "", ...keycloak }],
  ["both providers", keycloak],
])("accepts %s", async (_name, changes) => {
  await expect(load(changes)).resolves.toBeDefined()
})

test("drops the slash at the end of a backend URL", async () => {
  const { env } = await load({
    API_BASE_URL: "https://api.test/v1/",
    FASTAPI_AUTH_URL: "https://api.test/v1/auth//",
  })
  expect(env.API_BASE_URL).toBe("https://api.test/v1")
  expect(env.FASTAPI_AUTH_URL).toBe("https://api.test/v1/auth")
})

test.each([
  ["no provider", { FASTAPI_AUTH_URL: "" }],
  ["half a Keycloak", { ...keycloak, KEYCLOAK_CLIENT_SECRET: "" }],
  ["http on a public host", { APP_URL: "http://app.test" }],
  ["a short secret", { SESSION_SECRET: "short" }],
  ["the example secret on a public host", { APP_URL: "https://app.test" }],
])("refuses %s", async (_name, changes) => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(load(changes)).rejects.toThrow(/./)
})
