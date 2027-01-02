import { beforeEach, expect, test, vi } from "vite-plus/test"

import { answer } from "../sample.server"

const jar = vi.hoisted(() => new Map<string, string>())
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: (name: string) => jar.get(name),
  setCookie: (name: string, value: string) => jar.set(name, value),
  deleteCookie: (name: string) => jar.delete(name),
}))
beforeEach(() => {
  jar.clear()
})

const ask = (path: string, json?: object, who = "admin") =>
  answer(
    new Request(`http://sample.invalid${path}`, {
      method: json ? "POST" : "GET",
      headers: { Authorization: `Bearer sample-${who}` },
      body: JSON.stringify(json),
    })
  )
const create = (name: string, who?: string) =>
  ask("/projects", { name }, who).then(({ status }) => status)
const list = async (query = "sort=-created") => {
  const response = await ask(`/projects?page=1&page_size=10&${query}`)
  const { items, total }: { items: { name: string }[]; total: number } =
    await response.json()
  return { names: items.map(({ name }) => name), total }
}

test("keeps what a visitor adds in their own cookie, newest first", async () => {
  expect((await list()).total).toBe(35)
  expect(await create("Dự án của tôi", "member")).toBe(201)
  const { names, total } = await list()
  expect([names[0], total]).toEqual(["Dự án của tôi", 36])
  jar.clear()
  expect((await list()).total).toBe(35)
})

const createAll = (names: string[]) =>
  names.reduce<Promise<unknown>>(
    (before, name) => before.then(() => create(name)),
    Promise.resolve()
  )

test("keeps the last 20 and stays below what a browser accepts", async () => {
  await createAll(Array.from({ length: 25 }, (_, index) => `Mine ${index + 1}`))
  const { names, total } = await list("q=mine&sort=name")
  expect(total).toBe(20)
  expect(names).not.toContain("Mine 5")
  await createAll(
    Array.from({ length: 20 }, (_, index) => `${index + 10}${"ữ".repeat(58)}`)
  )
  expect(jar.get("sample-projects")?.length).toBeLessThanOrEqual(3800)
  expect((await list("q=29ữ")).total).toBe(1)
})

test.each([
  ["another shape", [{ name: "x" }]],
  ["a name that is too long", [["x".repeat(61), 1, "admin"]]],
  ["a person who does not exist", [["x", 1, "root"]]],
  ["a date that no clock can show", [["x", 1e15, "admin"]]],
  ["too many entries", Array.from({ length: 21 }, () => ["x", 1, "admin"])],
])("drops a cookie with %s", async (_, value) => {
  jar.set(
    "sample-projects",
    Buffer.from(JSON.stringify(value)).toString("base64url")
  )
  expect((await list()).total).toBe(35)
  expect(jar.has("sample-projects")).toBe(false)
})

test("drops a cookie that is not JSON", async () => {
  jar.set("sample-projects", "%%%")
  expect((await list()).total).toBe(35)
})

test.each([
  ["signed out", 401],
  ["forbidden", 403],
  ["broken", 500],
  ["unavailable", 503],
  ["a/b", 422],
  ["x".repeat(61), 422],
  ["", 422],
  ["Atlas 01", 409],
])("refuses the name %j with %i", async (name, status) => {
  expect(await create(name)).toBe(status)
  expect(jar.size).toBe(0)
})

test.each([
  ["admin@example.test", "password", 200],
  ["member@example.test", "password", 200],
  ["admin@example.test", "other", 401],
  ["admin", "password", 401],
  ["toString@example.test", "password", 401],
])("signs in %s with %s: %i", async (email, password, status) => {
  const response = await ask("/auth/sign-in", { email, password })
  expect(response.status).toBe(status)
})

test("shows the users to the admin only, and nothing to a stranger", async () => {
  const path = "/users?page=3&page_size=10"
  expect((await ask(path)).status).toBe(200)
  expect((await ask(path, undefined, "member")).status).toBe(403)
  expect((await ask("/users/me", undefined, "toString")).status).toBe(401)
})

test("is busy for the first call only", async () => {
  expect((await ask("/faults/busy")).status).toBe(503)
  expect((await ask("/faults/busy")).status).toBe(200)
  expect((await ask("/faults/busy")).status).toBe(503)
})
