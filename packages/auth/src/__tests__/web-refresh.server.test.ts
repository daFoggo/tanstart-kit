import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"
import type { PasswordProvider } from "../types"

const jar = vi.hoisted(() => ({
  request: new Map<string, string>(),
  response: new Map<string, string>(),
  sent: new Array<string>(),
  current: new Request("https://app.test/dashboard/"),
}))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => jar.current,
  getCookie: (name: string) => jar.request.get(name),
  getCookies: () => Object.fromEntries(jar.request),
  getRequestHeader: () =>
    [...jar.request].map((pair) => pair.join("=")).join("; "),
  setCookie: (name: string, value: string) => jar.response.set(name, value),
  setResponseHeader: () => {},
  deleteCookie: () => {},
  appendResponseHeader: (_name: string, value: string) => jar.sent.push(value),
}))

const user = { id: "u1", name: "Lan", email: null, roles: [] }
const web = vi.fn<typeof fetch>()
const password = {
  kind: "password",
  name: "Password",
  signIn: vi.fn<PasswordProvider["signIn"]>(),
  refresh: vi.fn<PasswordProvider["refresh"]>(),
} satisfies PasswordProvider

const create = (webOrigin?: string) =>
  createAuth({
    cookieName: "web",
    secret: "x".repeat(32),
    appUrl: "https://app.test",
    providers: { password },
    webOrigin,
  })

const tokens = (name: string, lifetime: number) => ({
  accessToken: `access-${name}`,
  refreshToken: `refresh-${name}`,
  expiresAt: Date.now() + lifetime,
})

async function sealed(name: string, lifetime: number) {
  password.signIn.mockResolvedValueOnce({
    tokens: tokens(name, lifetime),
    user,
  })
  await create().signIn("password", {
    email: "lan@example.test",
    password: "p",
  })
  const value = jar.response.get("__Host-web") ?? ""
  jar.response.clear()
  jar.current = new Request("https://app.test/dashboard/")
  return value
}

const answer = (...cookies: string[]) =>
  new Response(null, {
    status: 204,
    headers: cookies.map((cookie) => ["Set-Cookie", cookie]),
  })

beforeEach(async () => {
  vi.stubGlobal("fetch", web)
  vi.spyOn(console, "error").mockReturnValue()
  jar.request.set("__Host-web", await sealed("old", 30_000))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  web.mockReset()
  password.refresh.mockReset()
  jar.request.clear()
  jar.response.clear()
  jar.sent.length = 0
})

test("web refreshes with the visitor's cookie, and its new session is used and sent on", async () => {
  const old = jar.request.get("__Host-web")
  const line = `__Host-web=${encodeURIComponent(await sealed("new", 1_800_000))}; Path=/; HttpOnly`
  web.mockResolvedValueOnce(answer(line, "other=1; Path=/"))
  const auth = create("http://web.internal:3000")

  await expect(auth.load()).resolves.toMatchObject({
    accessToken: "access-new",
  })
  await expect(auth.load()).resolves.toMatchObject({
    accessToken: "access-new",
  })
  expect(web).toHaveBeenCalledOnce()
  const [url, options] = web.mock.calls[0] ?? []
  expect(url).toEqual(new URL("http://web.internal:3000/api/session"))
  expect(options).toMatchObject({
    headers: { Cookie: `__Host-web=${old}` },
    redirect: "error",
  })
  expect(jar.sent).toEqual([line])
  expect(password.refresh).not.toHaveBeenCalled()
})

test("a session that is not due does not ask web", async () => {
  jar.request.set("__Host-web", await sealed("fresh", 1_800_000))
  await expect(
    create("http://web.internal:3000").load()
  ).resolves.toMatchObject({ accessToken: "access-fresh" })
  expect(web).not.toHaveBeenCalled()
})

test("a session that web ended is over", async () => {
  web.mockResolvedValueOnce(answer("__Host-web=; Path=/; Max-Age=0"))
  await expect(create("http://web.internal:3000").load()).resolves.toBeNull()
  expect(jar.sent).toHaveLength(1)
})

test.each([
  ["is down", () => web.mockRejectedValueOnce(new TypeError("fetch failed"))],
  ["answers without a session", () => web.mockResolvedValueOnce(answer())],
])("the session stays when web %s", async (_name, fail) => {
  fail()
  await expect(
    create("http://web.internal:3000").load()
  ).resolves.toMatchObject({ accessToken: "access-old" })
  expect(jar.sent).toEqual([])
  expect(jar.response.size).toBe(0)
})

test("web never asks itself", async () => {
  jar.current = new Request("https://app.test/api/session")
  password.refresh.mockResolvedValueOnce(tokens("own", 1_800_000))
  await expect(
    create("http://web.internal:3000").load()
  ).resolves.toMatchObject({ accessToken: "access-own" })
  expect(web).not.toHaveBeenCalled()
})
