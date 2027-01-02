import { notFound, redirect } from "@tanstack/react-router"
import { execValidator } from "@tanstack/react-start"
import { afterEach, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import { ApiError } from "../../errors/api-error"
import { currentRequest, logConsole, logError } from "../log.server"

vi.mock("../../env.server", () => ({ env: {} }))

const output = vi.spyOn(console, "error").mockReturnValue()
afterEach(() => {
  output.mockClear()
})

const request = new Request("https://app.test/notes?token=secret", {
  method: "POST",
  headers: { Cookie: "web=secret", Authorization: "Bearer secret" },
  body: "secret",
})
const lines = () => output.mock.calls.map(([line]) => JSON.parse(String(line)))

test("writes one line for an error, without request secrets", () => {
  const error = new Error("boom", { cause: new TypeError("fetch failed") })
  logError("function", request, error)
  logError("loader", request, error)

  expect(lines()).toEqual([
    {
      time: expect.any(String),
      kind: "function",
      method: "POST",
      path: "/notes",
      status: 500,
      name: "Error",
      message: "boom",
      stack: error.stack,
      cause: "TypeError: fetch failed",
    },
  ])
  expect(String(output.mock.calls[0]?.[0])).not.toContain("secret")
})

test("writes a thrown value that is not an error once", () => {
  logError("loader", request, logError("function", request, "boom"))
  expect(lines()).toMatchObject([{ name: "Error", message: "boom" }])
})

test("does not log a wrapper whose cause was already logged", () => {
  const original = new Error("boom")
  logError("route", request, original)
  logError("route", request, new Error("wrapped", { cause: original }))
  logError(
    "route",
    request,
    new Error("wrapped", { cause: { status: 500, cause: original } })
  )
  expect(output).toHaveBeenCalledOnce()
})

test("unwraps a nested error cause object", () => {
  const error = new Error("Bad Gateway", {
    cause: { status: 502, cause: new TypeError("fetch failed") },
  })
  logError("route", request, error)
  expect(lines()).toMatchObject([
    { message: "Bad Gateway", cause: "TypeError: fetch failed" },
  ])
})

test("writes data that does not match a schema", () => {
  const { error } = z.object({ id: z.string() }).safeParse({ id: 1 })
  logError("function", request, error)
  expect(lines()).toMatchObject([{ name: "$ZodError" }])
})

test("gives errors a status, so that Start does not print them again", () => {
  expect(logError("route", request, new Error("boom"))).toHaveProperty(
    "status",
    500
  )
  const known = new ApiError(503)
  expect(logError("route", request, known)).toHaveProperty("status", 503)
})

test("hides the start of an answer that is not JSON", () => {
  const cause = new SyntaxError(`Unexpected token 'l', "lan@exampl"...`)
  logError("function", request, new ApiError(502, { cause }))
  expect(lines()).toMatchObject([{ cause: "SyntaxError" }])
})

test("names the status and the code of a failed request", () => {
  logError("function", request, new ApiError(409, { code: "name_taken" }))
  expect(lines()).toMatchObject([
    { name: "ApiError", message: "Request failed: 409 name_taken" },
  ])
})

test("writes nothing when the visitor leaves", () => {
  const visit = new AbortController()
  const left = new Request("https://app.test/", { signal: visit.signal })
  visit.abort()
  const thrown = logError("route", left, left.signal.reason)
  expect(thrown).toHaveProperty("status")
  expect(output).not.toHaveBeenCalled()

  logError("route", left, new Error("boom"))
  expect(output).toHaveBeenCalledOnce()
})

test("writes nothing for expected results", async () => {
  const rejected: unknown = await execValidator(
    z.object({ name: z.string() }),
    {}
  ).catch((error: unknown) => error)
  expect(rejected).toBeInstanceOf(Error)

  for (const thrown of [
    redirect({ to: "/" }),
    notFound(),
    new Response(null, { status: 403 }),
    rejected,
  ]) {
    logError("function", request, thrown)
  }
  expect(output).not.toHaveBeenCalled()
})

test.each([
  [{ error: "invalid_client", error_description: "lan@example.test" }],
  [new URLSearchParams("error=invalid_client&error_description=lan@x.test")],
])("names the reason a sign-in provider refused, and no more", (cause) => {
  logError("route", request, new Error("refused", { cause }))
  expect(lines()).toMatchObject([{ cause: "invalid_client" }])
  expect(output.mock.calls.join()).not.toContain("lan@")
})

test("hides the text that a SyntaxError quotes, and keeps the place", () => {
  const error = new SyntaxError(`Unexpected token 'l', "lan@exampl"...`)
  logError("function", request, error)
  expect(output.mock.calls.join()).not.toContain("lan@")
  expect(lines()).toMatchObject([
    { name: "SyntaxError", stack: expect.stringContaining("log.server.test") },
  ])
})

test("names the request that an error belongs to", () => {
  currentRequest.run({ id: "one", request }, () => {
    logError("function", request, new Error("boom"))
  })
  expect(lines()).toMatchObject([{ requestId: "one" }])
})

test("turns an error that other code prints into one line", () => {
  const error = new Error("boom")
  const before = console.error
  logConsole()
  currentRequest.run({ id: "one", request }, () => {
    console.error("[auth] refresh failed", error)
    console.error(error)
    console.error("only text")
  })
  console.error("outside a request", error)
  console.error = before

  expect(JSON.parse(String(output.mock.calls[0]?.[0]))).toMatchObject({
    kind: "console",
    requestId: "one",
    path: "/notes",
    message: "boom",
    note: "[auth] refresh failed",
  })
  expect(output.mock.calls.slice(1)).toEqual([
    ["only text"],
    ["outside a request", error],
  ])
})

test.each([
  ["Error in renderToReadableStream:", true],
  ["[auth] refresh failed", undefined],
])("%s says whether the page failed", (text, renderFailed) => {
  const before = console.error
  logConsole()
  const current = { id: "one", request }
  currentRequest.run(current, () => {
    console.error(text, new Error("boom"), {})
  })
  console.error = before
  expect(Reflect.get(current, "renderFailed")).toBe(renderFailed)
})

test("an error around a logged one keeps the reference to its line", () => {
  const cause = new Error("boom")
  const wrapper = new Error("could not load", { cause })
  const result = currentRequest.run({ id: "one", request }, () => {
    logError("function", request, cause)
    return logError("function", request, wrapper)
  })
  expect(lines()).toHaveLength(1)
  expect(result).toMatchObject({ requestId: "one", status: 500 })
})

test.each([
  ["function", 500],
  ["loader", 500],
  ["route", undefined],
  ["console", undefined],
] as const)("a %s error without a status is written as %s", (kind, status) => {
  logError(kind, request, new Error("boom"))
  expect(lines()[0]?.status).toBe(status)
})
