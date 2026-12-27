import { isNotFound } from "@tanstack/react-router"
import { afterEach, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import { api } from "../api.server"
import { ApiError } from "../../errors/api-error"
import { currentRequest, logError } from "../log.server"

const env = vi.hoisted((): { API_BASE_URL?: string } => ({
  API_BASE_URL: "http://api.test/v1",
}))
vi.mock("../../env.server", () => ({ env }))

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal("fetch", fetchMock)
afterEach(() => {
  fetchMock.mockReset()
  env.API_BASE_URL = "http://api.test/v1"
})

const session = { accessToken: "token" }
const schema = z.object({ id: z.string() })
const read = () => api(session, "/items/1", schema)

test("refuses to call the backend without API_BASE_URL", async () => {
  env.API_BASE_URL = undefined
  await expect(read()).rejects.toThrow("API_BASE_URL")
})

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

test("calls a public endpoint without a token", async () => {
  fetchMock.mockResolvedValue(Response.json({ id: "1" }))
  await api(null, "/items/1", schema)
  const [, init] = fetchMock.mock.calls[0] ?? []
  expect(new Headers(init?.headers).has("authorization")).toBe(false)
})

async function failure(status: number, body: string, method?: string) {
  fetchMock.mockResolvedValue(new Response(body, { status }))
  return api(session, "/items/1?q=lan", schema, { method }).catch(
    (error: unknown) => error
  )
}

test.each([
  [409, '{"type":"about:blank","detail":"lan exists"}', undefined, []],
  [409, '{"detail":"lan exists","code":"name_taken"}', "name_taken", []],
  [
    422,
    '{"detail":"lan","errors":[{"field":"body.email","message":"lan"}]}',
    undefined,
    ["email"],
  ],
  [
    422,
    '{"code":"validation_error","detail":[{"loc":["body","items",0,"name"],"msg":"lan","type":"missing"},{"loc":["query","page"],"msg":"lan"}]}',
    "validation_error",
    ["items.0.name", "page"],
  ],
  [403, '{"detail":"lan may not"}', undefined, []],
  [500, '{"detail":"SELECT lan"}', undefined, []],
  [502, "<html>lan", undefined, []],
  [400, '{"code":"lan may not do this","errors":"lan"}', undefined, []],
])("maps %d %s", async (status, body, code, fields) => {
  const error = await failure(status, body)
  expect(error).toBeInstanceOf(ApiError)
  expect(error).toMatchObject({ status, code, fields })
  expect(JSON.stringify([String(error), error])).not.toContain("lan")
})

test("a missing thing is not found when it is read, and leaves a log line", async () => {
  const output = vi.spyOn(console, "error").mockReturnValue()
  expect(await failure(404, '{"detail":"lan"}')).toSatisfy(isNotFound)
  expect(output).toHaveBeenCalledOnce()
  const line = String(output.mock.calls[0]?.[0])
  expect(JSON.parse(line)).toMatchObject({ path: "/items/1", status: 404 })
  expect(line).not.toContain("lan")
})

test("a missing thing is an error when it is written", async () => {
  expect(await failure(404, "{}", "PUT")).toMatchObject({ status: 404 })
})

test.each(["not json", "{}", ""])("rejects the body %j", async (body) => {
  fetchMock.mockResolvedValue(new Response(body))
  await expect(read()).rejects.toMatchObject({ status: 502 })
})

test("reports a network failure", async () => {
  fetchMock.mockRejectedValue(new TypeError("fetch failed"))
  await expect(read()).rejects.toMatchObject({ status: 503 })
})

const outage = () => Promise.reject(new TypeError("fetch failed"))
test.each([
  ["no answer", outage, "GET", "no answer"],
  ["500", async () => new Response("lan", { status: 500 }), "GET", 500],
  ["409", async () => new Response("{}", { status: 409 }), "POST", 409],
  ["wrong JSON", async () => new Response("lan"), "GET", 200],
  ["the wrong shape", async () => Response.json({ name: "lan" }), "GET", 200],
])("names the call in the one line for %s", async (_, answer, method, seen) => {
  const output = vi.spyOn(console, "error").mockReturnValue()
  output.mockClear()
  fetchMock.mockImplementation(answer)
  const error: unknown = await api(session, "/items/1?q=1\nlan", schema, {
    method: method === "GET" ? undefined : method,
    json: method === "GET" ? undefined : { name: "lan" },
  }).catch((thrown: unknown) => thrown)
  logError("function", new Request("https://app.test/"), error)
  expect(output).toHaveBeenCalledOnce()
  const line = String(output.mock.calls[0]?.[0])
  expect(JSON.parse(line)).toMatchObject({
    backend: { method, path: "/items/1", answer: seen },
  })
  expect(line).not.toMatch(/lan|Bearer|"token"/)
})

test("tells the backend which request it works for", async () => {
  fetchMock.mockResolvedValue(Response.json({ id: "1" }))
  const request = new Request("https://app.test/")
  await currentRequest.run({ id: "one", request }, read)
  const [, init] = fetchMock.mock.calls[0] ?? []
  expect(new Headers(init?.headers).get("x-request-id")).toBe("one")
})
