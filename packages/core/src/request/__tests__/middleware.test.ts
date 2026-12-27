import { expect, test, vi } from "vite-plus/test"

import { ApiError } from "../../errors/api-error"
import { currentRequest, logError } from "../log.server"
import {
  errorAdapter,
  errorMiddleware,
  securityMiddleware,
} from "../middleware"

const request = new Request("https://app.test/")
const setResponseStatus = vi.hoisted(() => vi.fn<(code: number) => void>())
vi.mock("../../env.server", () => ({ env: {} }))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://app.test/"),
  setResponseHeaders: () => {},
  setResponseStatus,
}))

const output = vi.spyOn(console, "error").mockReturnValue()

test.each([
  ["route", securityMiddleware],
  ["function", errorMiddleware],
])("writes one %s line and throws the error on", async (kind, middleware) => {
  output.mockClear()
  const error = new Error("boom")
  const next = () => Promise.reject(error)
  // @ts-expect-error -- only the parts that the middleware reads
  const result: unknown = middleware.options.server?.({ next, request })
  await expect(result).rejects.toBe(error)
  expect(output).toHaveBeenCalledOnce()
  expect(JSON.parse(String(output.mock.calls[0]?.[0]))).toMatchObject({ kind })
})

test("a redirect with fixed headers gets the policy", async () => {
  const response = Response.redirect("https://app.test/login")
  const next = () => Promise.resolve({ response })
  // @ts-expect-error -- only the parts that the middleware reads
  const result: unknown = securityMiddleware.options.server?.({ next, request })
  await expect(result).resolves.toHaveProperty(
    "response.headers",
    expect.toSatisfy((headers: Headers) =>
      headers.has("Content-Security-Policy")
    )
  )
})

test("a refused function does not decide the status of the page", async () => {
  const error = new ApiError(403)
  const next = () => Promise.reject(error)
  // @ts-expect-error -- only the parts that the middleware reads
  const result: unknown = errorMiddleware.options.server?.({ next, request })
  await expect(result).rejects.toMatchObject({ status: 403 })
  expect(setResponseStatus).not.toHaveBeenCalled()
})

function send(error: Error) {
  const sent: unknown = JSON.parse(
    JSON.stringify(errorAdapter.toSerializable(error))
  )
  return {
    text: JSON.stringify(sent),
    // @ts-expect-error -- the value went over the wire
    received: errorAdapter.fromSerializable(sent),
  }
}

test("the browser gets the same ApiError, without its cause", () => {
  const { text, received } = send(
    new ApiError(422, {
      code: "validation_error",
      fields: ["name"],
      cause: new Error("secret"),
      backend: { method: "GET", path: "/secret", answer: 422 },
    })
  )
  expect(text).not.toMatch(/secret|backend/)
  expect(received).toBeInstanceOf(ApiError)
  expect(received).toMatchObject({
    status: 422,
    code: "validation_error",
    fields: ["name"],
  })
})

test("an unknown error leaves as a reference to its line in the log", () => {
  output.mockClear()
  const error = new TypeError("secret")
  const { text, received } = currentRequest.run({ id: "one", request }, () => {
    const result = send(error)
    logError("loader", request, error)
    return result
  })
  expect(text).not.toContain("secret")
  expect(received).toBeInstanceOf(ApiError)
  expect(received).toMatchObject({ status: 500, requestId: "one" })
  expect(output).toHaveBeenCalledOnce()
  expect(JSON.parse(String(output.mock.calls[0]?.[0]))).toMatchObject({
    message: "secret",
    requestId: "one",
  })
})

test("rejected input is left to Start, so that it reaches its form", () => {
  expect(errorAdapter.test(new Error('[{"code":"too_small"}]'))).toBe(false)
  expect(errorAdapter.test({ message: "not an error" })).toBe(false)
  expect(errorAdapter.test(new Error("boom"))).toBe(true)
})
