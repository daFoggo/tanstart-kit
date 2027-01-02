import { createMiddleware } from "@tanstack/react-start"
import { expect, test, vi } from "vite-plus/test"

import {
  errorAdapter,
  errorMiddleware,
  securityMiddleware,
} from "../middleware"
import { fetchServerFn } from "../server-fn-fetch"
import { createAppStart } from "../start"

const origin = () => "https://app.test"

test("an app starts with security, CSRF, errors and no session", async () => {
  const options = await createAppStart(origin, []).getOptions()
  expect(options.requestMiddleware).toHaveLength(2)
  expect(options.requestMiddleware?.[0]).toBe(securityMiddleware)
  expect(options.functionMiddleware).toEqual([errorMiddleware])
  expect(options.serializationAdapters).toEqual([errorAdapter])
  expect(options.serverFns?.fetch).toBe(fetchServerFn)
})

test("what an app adds runs after them", async () => {
  const added = createMiddleware().server(({ next }) => next())
  const options = await createAppStart(origin, [added]).getOptions()
  expect(options.requestMiddleware?.[2]).toBe(added)
})

async function check(method: string, handlerType: string, from: HeadersInit) {
  const options = await createAppStart(origin, []).getOptions()
  const next = vi.fn<() => string>(() => "passed")
  const request = new Request("https://app.test/x", { method, headers: from })
  const run = options.requestMiddleware?.[1]?.options.server
  // @ts-expect-error -- only the parts that the middleware reads
  const result: unknown = await run?.({ request, handlerType, next })
  return result instanceof Response ? result.status : result
}

const elsewhere = { "Sec-Fetch-Site": "cross-site" }
const here = { "Sec-Fetch-Site": "same-origin" }

test.each([
  ["a POST from another site", "POST", "router", elsewhere, 403],
  [
    "a server function read from another site",
    "GET",
    "serverFn",
    elsewhere,
    403,
  ],
  [
    "a POST with another origin",
    "POST",
    "router",
    { Origin: "https://evil.test" },
    403,
  ],
  ["a POST of the same origin", "POST", "router", here, "passed"],
  [
    "a POST with our origin",
    "POST",
    "router",
    { Origin: "https://app.test" },
    "passed",
  ],
  ["a page opened from another site", "GET", "router", elsewhere, "passed"],
])("%s", async (_name, method, handlerType, headers, answer) => {
  await expect(check(method, handlerType, headers)).resolves.toBe(answer)
})
