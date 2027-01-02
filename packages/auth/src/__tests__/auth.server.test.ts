import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"
import { AuthRejected } from "../types"
import type { PasswordProvider, RedirectProvider, Tokens } from "../types"

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  response: new Map<string, string>(),
  current: {},
  maxAge: new Map<string, number | undefined>(),
  deleted: new Array<[string, string | undefined]>(),
}))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => jar.current,
  getCookie: (name: string) => jar.request.get(name),
  getCookies: () => Object.fromEntries(jar.request),
  setCookie: (name: string, value: string, options?: { maxAge?: number }) => {
    jar.response.set(name, value)
    jar.maxAge.set(name, options?.maxAge)
  },
  setResponseHeader: () => {},
  deleteCookie: (name: string, options?: { path?: string }) => {
    jar.deleted.push([name, options?.path])
  },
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
const hints = { locale: "vi", theme: "dark" }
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
    signOut: vi.fn<NonNullable<RedirectProvider["signOut"]>>(async () => {}),
    signOutUrl: vi.fn<NonNullable<RedirectProvider["signOutUrl"]>>(
      async () => "https://sso.test/logout"
    ),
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
  jar.deleted.length = 0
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
  expect(sessions).toMatchObject(
    Array.from({ length: 3 }, () => ({ accessToken: "access-2" }))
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
  expect(auth.hasEnded()).toBe(true)
  nextRequest()
  expect(auth.hasEnded()).toBe(false)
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

test.each([
  [0, 1],
  [9900, 1],
  [10_100, 2],
])(
  "%d ms after an outage the provider was asked %d times",
  async (wait, calls) => {
    const { auth, password } = setup()
    await auth.signIn("password", credentials)
    nextRequest()
    password.refresh.mockRejectedValue(new Error("down"))
    vi.advanceTimersByTime(31_000)
    await auth.load()
    nextRequest()
    vi.advanceTimersByTime(wait)
    await expect(auth.load()).resolves.toMatchObject({
      accessToken: "access-1",
    })
    expect(password.refresh).toHaveBeenCalledTimes(calls)
    expect(jar.response.size).toBe(0)
  }
)

test("a remembered outage gives no token once the old one has run out", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  password.refresh.mockRejectedValue(new Error("down"))
  vi.advanceTimersByTime(85_000)
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-1" })
  vi.advanceTimersByTime(6000)
  await expect(auth.load()).resolves.toMatchObject({ user, accessToken: null })
  expect(password.refresh).toHaveBeenCalledOnce()
})

test("an outage is forgotten on time in a process that was paused", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  password.refresh.mockRejectedValueOnce(new Error("down"))
  vi.advanceTimersByTime(31_000)
  await auth.load()
  vi.advanceTimersByTime(5000)
  vi.setSystemTime(Date.now() + 5100)
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-2" })
  jar.response.clear()
  jar.current = {}
  vi.advanceTimersByTime(5100)
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-2" })
  expect(password.refresh).toHaveBeenCalledTimes(2)
  vi.advanceTimersByTime(10_000)
  expect(vi.getTimerCount()).toBe(0)
})

test("a failure leaves the memory after 10 seconds without another request", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  vi.advanceTimersByTime(31_000)
  const failed = Date.now()
  password.refresh.mockRejectedValueOnce(new Error("down"))
  await auth.load()
  vi.advanceTimersByTime(10_000)
  vi.setSystemTime(failed)
  nextRequest()
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-2" })
})

test("the outage of one visitor does not touch another", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  const one = new Map(jar.request)
  await auth.signIn("password", credentials)
  nextRequest()
  const two = new Map(jar.request)
  vi.advanceTimersByTime(31_000)
  password.refresh.mockRejectedValueOnce(new Error("down"))
  jar.request = one
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-1" })
  nextRequest()
  jar.request = two
  await expect(auth.load()).resolves.toMatchObject({ accessToken: "access-3" })
})

test("a refusal is not remembered", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  const old = new Map(jar.request)
  vi.advanceTimersByTime(31_000)
  password.refresh.mockRejectedValue(new AuthRejected())
  await expect(auth.load()).resolves.toBeNull()
  nextRequest()
  jar.request = old
  await expect(auth.load()).resolves.toBeNull()
  expect(password.refresh).toHaveBeenCalledTimes(2)
})

test("revokes the newest token when the same request also refreshed", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  vi.advanceTimersByTime(31_000)
  await auth.load()
  await expect(auth.signOut("/login", hints)).resolves.toBeUndefined()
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
    else if (action === "signOut") await auth.signOut("/login", hints)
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
  expect(auth.hasEnded()).toBe(true)
  nextRequest()
  await expect(auth.load()).resolves.toBeNull()
  expect(password.signOut).not.toHaveBeenCalled()
})

test("finishes a redirect sign-in once, on this app's address", async () => {
  const { auth, sso } = setup()
  await expect(auth.start("sso", "/account", hints)).resolves.toBe(
    "https://sso.test/authorize"
  )
  expect(sso.start).toHaveBeenCalledWith(
    "https://app.test/auth/callback",
    hints
  )
  expect(jar.maxAge.get("__Host-test-flow")).toBe(30 * 60)
  nextRequest()

  const callback = "http://proxy.internal/auth/callback?code=c&state=s"
  await expect(auth.flow()).resolves.toEqual({
    provider: "sso",
    returnTo: "/account",
  })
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
  await auth.start("sso", "//evil.test", hints)
  nextRequest()
  await expect(auth.flow()).resolves.toMatchObject({ returnTo: "/" })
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

async function signedInWithSso() {
  const { auth, sso } = setup()
  await auth.start("sso", "/", hints)
  nextRequest()
  await auth.finish("https://app.test/auth/callback?code=c&state=s")
  nextRequest()
  return { auth, sso }
}

test("signs out here, revokes, then sends the visitor to the provider", async () => {
  const { auth, sso } = await signedInWithSso()
  await expect(auth.signOut("/vi/login", hints)).resolves.toBe(
    "https://sso.test/logout"
  )
  expect(sso.signOut).toHaveBeenCalledExactlyOnceWith("refresh-1")
  expect(sso.signOutUrl).toHaveBeenCalledExactlyOnceWith(
    "https://app.test/vi/login",
    hints
  )
  nextRequest()
  await expect(auth.load()).resolves.toBeNull()
})

test.each(["signOut", "signOutUrl"] as const)(
  "stays in the app when %s of the provider fails",
  async (step) => {
    const { auth, sso } = await signedInWithSso()
    sso[step].mockRejectedValueOnce(new Error("down"))
    await expect(auth.signOut("/login", hints)).resolves.toBeUndefined()
    nextRequest()
    await expect(auth.load()).resolves.toBeNull()
  }
)

test("signing out without a session stays in the app", async () => {
  const { auth, sso } = setup()
  await expect(auth.signOut("/login", hints)).resolves.toBeUndefined()
  expect(sso.signOutUrl).not.toHaveBeenCalled()
})

test("signing out never leads to another site", async () => {
  const { auth, sso } = await signedInWithSso()
  await auth.signOut("//evil.test", hints)
  expect(sso.signOutUrl).toHaveBeenCalledWith("https://app.test/", hints)
})

test("has no sign-in in progress without its cookie", async () => {
  const { auth } = setup()
  await expect(auth.flow()).resolves.toBeUndefined()
})

test("a session of a provider that only another app has is ended here, not deleted", async () => {
  const { auth, sso } = await signedInWithSso()
  const { refresh, signIn } = setup().password
  const other = createAuth({
    cookieName: "test",
    secret: "x".repeat(32),
    appUrl: "https://app.test",
    providers: {
      password: { kind: "password", name: "Password", refresh, signIn },
    },
  })
  await expect(other.load()).resolves.toBeNull()
  expect(other.hasEnded()).toBe(true)
  expect(jar.response.size).toBe(0)
  const line = vi.mocked(console.error).mock.calls
  expect(line).toEqual([
    [expect.stringMatching(/^\[auth\] /), expect.any(Error)],
  ])
  expect(String(line[0]?.[1])).toContain('"sso"')
  expect(String(line)).not.toMatch(/u1|Lan|access-|refresh-/)

  nextRequest()
  await expect(auth.load()).resolves.toMatchObject({ provider: "sso" })
  expect(sso.signOut).not.toHaveBeenCalled()
})

const allPersonal = [
  ["personal-one", "/"],
  ["personal-two", "/"],
]

function leaveCookies() {
  for (const name of [
    "personal-one",
    "personal-a b",
    "personal-ñ",
    "personal-two",
    "theme",
    "impersonal-x",
  ]) {
    jar.request.set(name, "kept by the person before")
  }
}

test("each way to sign in clears the cookies of the person before", async () => {
  const { auth } = setup()
  leaveCookies()
  await auth.signIn("password", credentials)
  expect(jar.deleted).toEqual(allPersonal)
  jar.deleted.length = 0
  await signedInWithSso()
  expect(jar.deleted).toEqual(allPersonal)
})

test("signing out clears the cookies of the person, also when it fails", async () => {
  const { auth, password } = setup()
  await auth.signIn("password", credentials)
  nextRequest()
  leaveCookies()
  jar.deleted.length = 0
  password.signOut.mockRejectedValueOnce(new Error("down"))
  await auth.signOut("/login", hints)
  expect(jar.deleted).toEqual(allPersonal)
})
