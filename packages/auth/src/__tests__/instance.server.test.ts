import { afterEach, expect, test, vi } from "vite-plus/test"

const rejected = { name: "AuthRejected" }

const getCookie = vi.hoisted(() => vi.fn<(name: string) => string>())
vi.mock("@tanstack/react-start/server", () => ({
  getCookie,
  getCookies: () => ({}),
  getRequest: () => new Request("http://localhost:3000/"),
  deleteCookie: () => {},
}))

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
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.resetModules()
})

const noSecret = { SESSION_SECRET: "" }

test.each([
  ["nothing set", noSecret],
  ["a secret and no provider", {}],
])("with %s, everyone is a guest", async (_name, changes) => {
  getCookie.mockReturnValue("the session cookie of an earlier deployment")
  const { auth } = await load(changes)
  expect(auth.options()).toEqual([])
  await expect(auth.load()).resolves.toBeNull()
  await expect(auth.flow()).resolves.toBeUndefined()
  await expect(auth.signOut("/", { locale: "en", theme: "" })).resolves.toBe(
    undefined
  )
  await expect(
    auth.signIn("password", { email: "a@b.test", password: "p" })
  ).rejects.toMatchObject(rejected)
  await expect(
    auth.start("keycloak", "/", { locale: "en", theme: "" })
  ).rejects.toMatchObject(rejected)
  await expect(
    auth.finish("http://localhost:3000/auth/callback")
  ).rejects.toMatchObject(rejected)
})

test("a guard refuses the old session cookie when no provider is set", async () => {
  getCookie.mockReturnValue("the session cookie of an earlier deployment")
  await load(noSecret)
  const { auth } = await import("../instance.server")
  const { requireUser } = await import("../session")
  const next = vi.fn<() => void>()
  const context = { session: await auth.load() }
  // @ts-expect-error -- only the parts that the middleware reads
  const result: unknown = requireUser.options.server?.({ next, context })
  await expect(result).rejects.toMatchObject({ options: { to: "/login" } })
  expect(next).not.toHaveBeenCalled()
})

test("a production server says once that no sign-in is set up", async () => {
  vi.stubEnv("PROD", true)
  const output = vi.spyOn(console, "error").mockReturnValue()
  await load(noSecret)
  expect(output).toHaveBeenCalledOnce()
  expect(String(output.mock.calls[0]?.[0])).toContain("No sign-in is set up")
})

test("a production server with a provider does not say it", async () => {
  vi.stubEnv("PROD", true)
  const output = vi.spyOn(console, "error").mockReturnValue()
  await load(password)
  expect(output).not.toHaveBeenCalled()
})

test.each([
  ["a password provider alone", password, ["password"]],
  ["Keycloak alone", keycloak, ["keycloak"]],
  ["both providers", { ...password, ...keycloak }, ["password", "keycloak"]],
])("accepts %s", async (_name, changes, ids) => {
  const { auth } = await load(changes)
  expect(auth.options().map(({ id }) => id)).toEqual(ids)
})
