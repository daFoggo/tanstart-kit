import { EventEmitter, once } from "node:events"

import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"
import { AuthRejected } from "../types"
import type { PasswordProvider, SessionStore, Tokens } from "../types"

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  response: new Map<string, string>(),
  current: {},
}))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => jar.current,
  getCookie: (name: string) => jar.request.get(name),
  getCookies: () => Object.fromEntries(jar.request),
  setCookie: (name: string, value: string) => jar.response.set(name, value),
  setResponseHeader: () => {},
  deleteCookie: () => {},
}))

const hints = { locale: "en", theme: "system" }

function nextRequest() {
  for (const [name, value] of jar.response) {
    if (value) jar.request.set(name, value)
    else jar.request.delete(name)
  }
  jar.response.clear()
  jar.current = {}
}
function loseResponse() {
  jar.response.clear()
  jar.current = {}
}

function memoryStore() {
  const values = new Map<string, { value: string; until: number }>()
  const state = { down: false }
  const read = (key: string) => {
    if (state.down) throw new Error("store down")
    const found = values.get(key)
    return found && found.until > Date.now() ? found.value : null
  }
  const write = (key: string, value: string, ttl: number) => {
    values.set(key, { value, until: Date.now() + ttl * 1000 })
  }
  const store: SessionStore = {
    get: async (key) => read(key),
    set: async (key, value, ttl) => {
      read(key)
      write(key, value, ttl)
    },
    replace: async (key, value, ttl) => {
      if (read(key) === null) return false
      write(key, value, ttl)
      return true
    },
    take: async (key) => {
      const value = read(key)
      values.delete(key)
      return value
    },
    lock: async (key, ttl) => {
      if (read(key) !== null) return null
      const owner = crypto.randomUUID()
      write(key, owner, ttl)
      return owner
    },
    unlock: async (key, owner) => {
      if (read(key) === owner) values.delete(key)
    },
  }
  return { store, values, state }
}

function holdRefresh(outcome: () => Tokens) {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  return {
    refresh: async () => {
      await released
      return outcome()
    },
    release: () => gate.emit("release"),
  }
}

const user = {
  id: "u1",
  name: "Lan Tran",
  email: "lan@example.test",
  roles: ["a"],
}
const credentials = { email: "lan@example.test", password: "secret1" }
let issued = 0
const issue = (): Tokens => {
  issued += 1
  return {
    accessToken: `access-${issued}`,
    refreshToken: `refresh-${issued}`,
    expiresAt: Date.now() + 90_000,
  }
}

function setup() {
  const used = new Set<string>()
  const password = {
    kind: "password",
    name: "Password",
    signIn: vi.fn<PasswordProvider["signIn"]>(async () => ({
      tokens: issue(),
      user,
    })),
    refresh: vi.fn<PasswordProvider["refresh"]>(async (token) => {
      if (used.has(token)) throw new AuthRejected()
      used.add(token)
      return issue()
    }),
    signOut: vi.fn<NonNullable<PasswordProvider["signOut"]>>(async () => {}),
  } satisfies PasswordProvider
  const memory = memoryStore()
  const instance = () =>
    createAuth({
      cookieName: "test",
      secret: "x".repeat(32),
      appUrl: "https://app.test",
      providers: { password },
      store: memory.store,
    })
  return { first: instance(), second: instance(), password, ...memory }
}

async function signedIn() {
  const parts = setup()
  await parts.first.signIn("password", credentials)
  nextRequest()
  return parts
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

test("an app without the provider of a session leaves it in the store", async () => {
  const { first, store, values } = await signedIn()
  const other = createAuth({
    cookieName: "test",
    secret: "x".repeat(32),
    appUrl: "https://app.test",
    providers: {},
    store,
  })
  const saved = new Map(values)
  await expect(other.load()).resolves.toBeNull()
  expect(values).toEqual(saved)
  expect(jar.response.size).toBe(0)
  jar.current = {}
  await expect(first.load()).resolves.toMatchObject({ user })
})

test("two instances share a session and refresh it once", async () => {
  const { first, second, password } = await signedIn()
  await expect(second.load()).resolves.toEqual({
    provider: "password",
    user,
    accessToken: "access-1",
  })
  vi.advanceTimersByTime(31_000)
  let sessions: unknown[] = []
  const loading = Promise.all([
    first.load(),
    second.load(),
    first.load(),
    second.load(),
  ])
  await vi.waitFor(async () => {
    sessions = await Promise.race([loading, Promise.resolve([])])
    expect(sessions).toHaveLength(4)
  })
  expect(sessions).toEqual(
    Array.from({ length: 4 }, () => ({
      provider: "password",
      user,
      accessToken: "access-2",
    }))
  )
  expect(password.refresh).toHaveBeenCalledExactlyOnceWith("refresh-1")
})

test("the store holds nothing readable and the cookie holds no token", async () => {
  const { values } = await signedIn()
  const stored = JSON.stringify([...values])
  for (const secret of ["access-1", "refresh-1", "lan@", user.name]) {
    expect(stored).not.toContain(secret)
  }
  expect([...jar.request.values()].join().length).toBeLessThan(500)
})

test("a session copied onto the key of another is refused", async () => {
  const { first, values } = await signedIn()
  const [victim] = values.values()
  jar.request.clear()
  await first.signIn("password", credentials)
  nextRequest()
  const own = [...values.keys()].at(-1)
  if (!victim || own === undefined) throw new Error("no sessions")
  values.set(own, victim)
  await expect(first.load()).resolves.toBeNull()
})

test("sign-out wins over a refresh that is running", async () => {
  const { first, second, password } = await signedIn()
  const old = new Map(jar.request)
  vi.advanceTimersByTime(31_000)
  const held = holdRefresh(issue)
  password.refresh.mockImplementationOnce(held.refresh)
  const loading = first.load()
  await vi.waitFor(() => {
    expect(password.refresh).toHaveBeenCalled()
  })
  await second.signOut("/login", hints)
  held.release()
  await expect(loading).resolves.toBeNull()
  expect(password.signOut.mock.calls).toEqual([["refresh-1"], ["refresh-2"]])

  jar.request = old
  loseResponse()
  await expect(first.load()).resolves.toBeNull()
})

test("a request that read the session before sign-out does not get it back", async () => {
  const { first, store, values } = await signedIn()
  const [before] = values.values()
  vi.advanceTimersByTime(31_000)
  await first.load()
  loseResponse()
  await first.signOut("/login", hints)
  loseResponse()
  vi.spyOn(store, "get").mockResolvedValueOnce(before?.value ?? null)
  await expect(first.load()).resolves.toBeNull()
})

test("a cookie copied before sign-out stops working", async () => {
  const { first, second } = await signedIn()
  const copied = new Map(jar.request)
  await first.signOut("/login", hints)
  nextRequest()
  expect(jar.request.size).toBe(0)
  jar.request = copied
  await expect(second.load()).resolves.toBeNull()
})

test("a lost response does not end the session", async () => {
  const { first, second } = await signedIn()
  vi.advanceTimersByTime(31_000)
  await first.load()
  loseResponse()
  vi.advanceTimersByTime(20_000)
  await expect(second.load()).resolves.toMatchObject({
    accessToken: "access-2",
  })
})

test("an active visitor stays signed in for longer than 30 days", async () => {
  const { first } = await signedIn()
  for (let day = 0; day < 40; day += 1) {
    vi.advanceTimersByTime(24 * 60 * 60 * 1000)
    // oxlint-disable-next-line no-await-in-loop -- each day follows the one before
    await expect(first.load()).resolves.toMatchObject({ user })
    nextRequest()
  }
})

test("an instance that paused past its lock does not end the newer session", async () => {
  const { first, second, password } = await signedIn()
  vi.advanceTimersByTime(31_000)
  const held = holdRefresh(() => {
    throw new AuthRejected()
  })
  password.refresh.mockImplementationOnce(held.refresh)
  const paused = first.load()
  await vi.waitFor(() => {
    expect(password.refresh).toHaveBeenCalledOnce()
  })
  vi.advanceTimersByTime(31_000)
  await expect(second.load()).resolves.toMatchObject({
    accessToken: "access-2",
  })
  held.release()
  await expect(paused).resolves.toMatchObject({ accessToken: "access-2" })
  await expect(second.load()).resolves.toMatchObject({
    accessToken: "access-2",
  })
})

test("parallel requests share the failure of a provider", async () => {
  const { first, password } = await signedIn()
  vi.advanceTimersByTime(31_000)
  password.refresh.mockRejectedValue(new Error("down"))
  await Promise.all([first.load(), first.load(), first.load()])
  expect(password.refresh).toHaveBeenCalledOnce()
})

test.each([
  [0, 1],
  [9900, 1],
  [10_100, 2],
])(
  "%d ms after an outage the provider was asked %d times",
  async (wait, calls) => {
    const { first, password } = await signedIn()
    password.refresh.mockRejectedValue(new Error("down"))
    vi.advanceTimersByTime(31_000)
    await first.load()
    nextRequest()
    vi.advanceTimersByTime(wait)
    await expect(first.load()).resolves.toMatchObject({
      accessToken: "access-1",
    })
    expect(password.refresh).toHaveBeenCalledTimes(calls)
  }
)

test("a failure leaves the memory after 10 seconds without another request", async () => {
  const { first, password } = await signedIn()
  vi.advanceTimersByTime(31_000)
  const failed = Date.now()
  password.refresh.mockRejectedValueOnce(new Error("down"))
  await first.load()
  vi.advanceTimersByTime(10_000)
  vi.setSystemTime(failed)
  nextRequest()
  await expect(first.load()).resolves.toMatchObject({ accessToken: "access-2" })
})

test("a remembered outage does not hide the refresh of another server", async () => {
  const { first, second, password } = await signedIn()
  password.refresh.mockRejectedValueOnce(new Error("down"))
  vi.advanceTimersByTime(31_000)
  await first.load()
  await expect(second.load()).resolves.toMatchObject({
    accessToken: "access-2",
  })
  await expect(first.load()).resolves.toMatchObject({ accessToken: "access-2" })
})

test("a server that gives up waiting for another keeps the session", async () => {
  const { first, password, store, values } = await signedIn()
  vi.advanceTimersByTime(31_000)
  const [key] = values.keys()
  await store.lock(`lock:${key}`, 60)
  const lock = vi.spyOn(store, "lock")
  let session: unknown
  const loading = first.load()
  await vi.waitFor(() => {
    expect(lock).toHaveBeenCalled()
  })
  vi.advanceTimersByTime(25_000)
  await vi.waitFor(async () => {
    session = await Promise.race([loading, Promise.resolve(undefined)])
    expect(session).toBeDefined()
  })
  expect(session).toMatchObject({ user, accessToken: "access-1" })

  const tries = lock.mock.calls.length
  await expect(first.load()).resolves.toMatchObject({
    accessToken: "access-1",
  })
  expect(lock).toHaveBeenCalledTimes(tries)
  expect(password.refresh).not.toHaveBeenCalled()
  expect(jar.response.size).toBe(0)
})

test("ends the session when the refresh is rejected", async () => {
  const { first, password, values } = await signedIn()
  vi.advanceTimersByTime(31_000)
  password.refresh.mockRejectedValueOnce(new AuthRejected())
  await expect(first.load()).resolves.toBeNull()
  nextRequest()
  expect(jar.request.size).toBe(0)
  expect(values.size).toBe(0)
})

test("keeps the session while the provider is down", async () => {
  const { first, password } = await signedIn()
  password.refresh.mockRejectedValue(new Error("down"))
  vi.advanceTimersByTime(31_000)
  await expect(first.load()).resolves.toMatchObject({ accessToken: "access-1" })
  vi.advanceTimersByTime(60_000)
  await expect(first.load()).resolves.toMatchObject({ user, accessToken: null })
  expect(jar.response.size).toBe(0)
})

test("while the store is down, sign-out fails and the cookie stays", async () => {
  const { first, state } = await signedIn()
  state.down = true
  await expect(first.load()).resolves.toBe("unavailable")
  await expect(first.signOut("/login", hints)).rejects.toThrow("store down")
  await expect(first.signIn("password", credentials)).rejects.toThrow(
    "store down"
  )
  expect(jar.response.size).toBe(0)

  state.down = false
  await expect(first.load()).resolves.toMatchObject({ user })
})

test("a guest does not need the store", async () => {
  const { first, state } = setup()
  state.down = true
  await expect(first.load()).resolves.toBeNull()
})

test("clear drops the cookie even when the store is down", async () => {
  const { first, state, password } = await signedIn()
  state.down = true
  await first.clear()
  nextRequest()
  expect(jar.request.size).toBe(0)
  expect(password.signOut).not.toHaveBeenCalled()
})

test("a new sign-in ends the session it replaces", async () => {
  const { first, second } = await signedIn()
  const old = new Map(jar.request)
  await first.signIn("password", credentials)
  nextRequest()
  await expect(second.load()).resolves.toMatchObject({
    accessToken: "access-2",
  })
  jar.request = old
  await expect(second.load()).resolves.toBeNull()
})

test("a cookie from before the store counts as signed out", async () => {
  const { first, password } = setup()
  const without = createAuth({
    cookieName: "test",
    secret: "x".repeat(32),
    appUrl: "https://app.test",
    providers: { password },
  })
  await without.signIn("password", credentials)
  nextRequest()
  await expect(first.load()).resolves.toBeNull()
  await first.signIn("password", credentials)
  nextRequest()
  await expect(first.load()).resolves.toMatchObject({ user })
  await expect(without.load()).resolves.toBeNull()
})

test("a stored session lives no longer than its refresh token", async () => {
  const { first, password, values } = setup()
  const minutes = 60_000
  password.signIn.mockResolvedValue({
    tokens: { ...issue(), refreshExpiresAt: Date.now() + 30 * minutes },
    user,
  })
  await first.signIn("password", credentials)
  const [stored] = values.values()
  const lifetime = (stored?.until ?? 0) - Date.now()
  expect(lifetime).toBeGreaterThan(29 * minutes)
  expect(lifetime).toBeLessThanOrEqual(30 * minutes)
})

test("a cookie whose session is gone counts as ended", async () => {
  const { first, values } = await signedIn()
  values.clear()
  nextRequest()
  await expect(first.load()).resolves.toBeNull()
  expect(first.hasEnded()).toBe(true)
})
