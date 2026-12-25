import { expect, test, vi } from "vite-plus/test"

import { ApiError } from "../api-error"
import { errorMiddleware, securityMiddleware } from "../middleware"

const request = new Request("https://app.test/")
const setResponseStatus = vi.hoisted(() => vi.fn<(code: number) => void>())
vi.mock("@/env.server", () => ({ env: {} }))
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
