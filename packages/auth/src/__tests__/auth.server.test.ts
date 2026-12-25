import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"
import { AuthRejected } from "../types"
import type { PasswordProvider, RedirectProvider, Tokens } from "../types"

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  response: new Map<string, string>(),
  current: {},
}))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => jar.current,
  getCookie: (name: string) => jar.request.get(name),
  setCookie: (name: string, value: string) => jar.response.set(name, value),
  setResponseHeader: () => {},
}))

function nextRequest() {
  for (const [name, value] of jar.response) {
    if (value) jar.request.set(name, value)
    else jar.request.delete(name)
  }
  jar.response.clear()
  jar.current = {}
}

const user = { id: "u1", name: "Lan", email: null, roles: ["admin"] }
const credentials = { email: "lan@example.test", password: "secret1" }
let issued = 0
const issue = (lifetime: number): Tokens => {
  issued += 1
  return {
    accessToken: `access-${issued}`,
    refreshToken: `refresh-${issued}`,
    expiresAt: Date.now() + lifetime,
  }
}

function setup() {
  const password = {
    kind: "password",
    name: "Password",
    signIn: vi.fn<PasswordProvider["signIn"]>(async () => ({
      tokens: issue(90_000),
      user,
    })),
    refresh: vi.fn<PasswordProvider["refresh"]>(async () => issue(90_000)),
    signOut: vi.fn<NonNullable<PasswordProvider["signOut"]>>(async () => {}),
  } satisfies PasswordProvider
  const sso = {
    kind: "redirect",
    name: "SSO",
    start: vi.fn<RedirectProvider["start"]>(async () => ({
      url: "https://sso.test/authorize",
      check: { state: "s", nonce: "n", codeVerifier: "v" },
    })),
    finish: vi.fn<RedirectProvider["finish"]>(async () => ({
      tokens: issue(90_000),
      user,
    })),
    refresh: vi.fn<RedirectProvider["refresh"]>(async () => issue(90_000)),
  } satisfies RedirectProvider
  const auth = createAuth({
    cookieName: "test",
    secret: "x".repeat(32),
    appUrl: "https://app.test",
    providers: { password, sso },
  })
  return { auth, password, sso }
}

beforeEach(() => {
  issued = 0
  vi.useFakeTimers()
  vi.spyOn(console, "error").mockReturnValue()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  jar.request.clear()
  jar.response.clear()
})

test("signs in, and refreshes once for parallel requests near expiry", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  await expect(auth.load()).resolves.toEqual({
    provider: "password",
    user,
    accessToken: "access-1",
  })
  expect(password.refresh).not.toHaveBeenCalled()

  vi.advanceTimersByTime(31_000)
  const sessions = await Promise.all([auth.load(), auth.load(), auth.load()])
  expect(sessions.map((s) => s?.accessToken)).toEqual(
    Array.from({ length: 3 }, () => "access-2")
  )
  expect(password.refresh).toHaveBeenCalledExactlyOnceWith("refresh-1")
})

test("reads a session saved before users had roles", async () => {
  const { auth, password } = setup()
  const { roles: _, ...oldUser } = user
  password.signIn.mockResolvedValueOnce({
    tokens: issue(90_000),
    // @ts-expect-error -- the shape that older cookies hold
    user: oldUser,
  })
  await auth.signIn("password", credentials)
  nextRequest()
  await expect(auth.load()).resolves.toMatchObject({
    user: { ...oldUser, roles: [] },
  })
})

test("ends the session when the refresh is rejected", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  vi.advanceTimersByTime(31_000)
  password.refresh.mockRejectedValueOnce(new AuthRejected())
  await expect(auth.load()).resolves.toBeNull()
  nextRequest()
  expect(jar.request.size).toBe(0)
})

test("keeps the session during an outage", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  password.refresh.mockRejectedValue(new Error("down"))

  vi.advanceTimersByTime(31_000)
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-1" })
  vi.advanceTimersByTime(60_000)
  await expect(auth.load()).resolves.toMatchObject({ user, accessToken: null })
  expect(jar.response.size).toBe(0)
})

test("revokes the newest token when the same request also refreshed", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  vi.advanceTimersByTime(31_000)
  await auth.load()
  await auth.signOut()
  expect(password.signOut).toHaveBeenCalledExactlyOnceWith("refresh-2")
  nextRequest()
  await expect(auth.load()).resolves.toBeNull()
})

test.each(["signOut", "clear", "signIn"] as const)(
  "%s replaces a session that outgrew one cookie in the same request",
  async (action) => {
    const { auth, password } = setup()
    await auth.signIn("password", credentials)
    nextRequest()
    vi.advanceTimersByTime(31_000)
    password.refresh.mockResolvedValueOnce({
      ...issue(90_000),
      accessToken: "x".repeat(5000),
    })
    await auth.load()
    expect(jar.response.has("__Host-test.1")).toBe(true)

    if (action === "signIn") await auth.signIn("password", credentials)
    else await auth[action]()
    nextRequest()
    expect([...jar.request.keys()]).toEqual(
      action === "signIn" ? ["__Host-test"] : []
    )
  }
)

test("clear ends a session that the backend refuses, without telling the provider", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  await auth.clear()
  nextRequest()
  await expect(auth.load()).resolves.toBeNull()
  expect(password.signOut).not.toHaveBeenCalled()
})

test("finishes a redirect sign-in once, on this app's address", async () => {
  const { auth, sso } = setup()
  await expect(auth.start("sso", "/account")).resolves.toBe(
    "https://sso.test/authorize"
  )
  expect(sso.start).toHaveBeenCalledWith("https://app.test/auth/callback")
  nextRequest()

  const callback = "http://proxy.internal/auth/callback?code=c&state=s"
  await expect(auth.returnTo()).resolves.toBe("/account")
  await auth.finish(callback)
  expect(sso.finish.mock.calls[0]?.[0].href).toBe(
    "https://app.test/auth/callback?code=c&state=s"
  )
  nextRequest()
  await expect(auth.load()).resolves.toMatchObject({ provider: "sso" })
  await expect(auth.finish(callback)).rejects.toBeInstanceOf(AuthRejected)
})

test("does not return to another site", async () => {
  const { auth } = setup()
  await auth.start("sso", "//evil.test")
  nextRequest()
  await expect(auth.returnTo()).resolves.toBe("/")
})

test.each(["nope", "constructor", "sso"])(
  "rejects a password sign-in with provider %j",
  async (id) => {
    const { auth } = setup()
    await expect(auth.signIn(id, credentials)).rejects.toBeInstanceOf(
      AuthRejected
    )
  }
)

test("ignores a cookie sealed with another secret", async () => {
  const { auth } = setup()
  jar.request.set("__Host-test", "forged")
  await expect(auth.load()).resolves.toBeNull()
})
