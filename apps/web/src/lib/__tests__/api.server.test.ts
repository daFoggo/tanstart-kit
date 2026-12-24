import { afterEach, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import { api } from "../api.server"
import { ForbiddenError } from "../forbidden"

vi.mock("@/env.server", () => ({ env: { API_BASE_URL: "http://api.test/v1" } }))

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal("fetch", fetchMock)
afterEach(() => {
  fetchMock.mockReset()
})

const session = { accessToken: "token" }
const schema = z.object({ id: z.string() })
const read = () => api(session, "/items/1", schema)

test("sends the token and returns the validated body", async () => {
  fetchMock.mockResolvedValue(Response.json({ id: "1", extra: true }))
  await expect(read()).resolves.toEqual({ id: "1" })
  const [url, init] = fetchMock.mock.calls[0] ?? []
  expect(url).toBe("http://api.test/v1/items/1")
  expect(new Headers(init?.headers).get("authorization")).toBe("Bearer token")
})

test("sends JSON and accepts an empty answer", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
  await expect(
    api(session, "/items/1", z.undefined(), { method: "PUT", json: { a: 1 } })
  ).resolves.toBeUndefined()
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: "PUT",
    body: '{"a":1}',
  })
})

test.each([
  [409, '{"title":"Conflict","detail":"Taken"}', "Taken"],
  [404, '{"detail":"Not found","code":"x"}', "Not found"],
  [422, '{"detail":[{"msg":"bad"}]}', "The request failed"],
  [502, "<html>", "The request failed"],
  [500, '{"detail":"SELECT * FROM users"}', "The request failed"],
])("maps %d %s", async (status, body, message) => {
  fetchMock.mockResolvedValue(new Response(body, { status }))
  await expect(read()).rejects.toMatchObject({ status, message })
})

test("reports a refused permission without the backend's words", async () => {
  fetchMock.mockResolvedValue(
    new Response('{"detail":"lan may not"}', { status: 403 })
  )
  const error: unknown = await read().catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ForbiddenError)
  expect(error).toMatchObject({ message: "Forbidden" })
})

test.each(["not json", "{}", ""])("rejects the body %j", async (body) => {
  fetchMock.mockResolvedValue(new Response(body))
  await expect(read()).rejects.toMatchObject({ status: 502 })
})

test("reports a network failure", async () => {
  fetchMock.mockRejectedValue(new TypeError("fetch failed"))
  await expect(read()).rejects.toMatchObject({ status: 503 })
})
