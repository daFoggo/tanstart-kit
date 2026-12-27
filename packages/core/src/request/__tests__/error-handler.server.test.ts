import { afterEach, expect, test, vi } from "vite-plus/test"

import { createErrorHandler } from "../error-handler.server"

class HTTPError extends Error {
  override name = "HTTPError"
  status: number
  constructor(
    message: string,
    { status, ...options }: { status: number; cause?: unknown }
  ) {
    super(message, options)
    this.status = status
  }
}

const handle = createErrorHandler(
  ({ status }) =>
    new Response("page", { status, headers: { "Content-Type": "text/html" } })
)

const output = vi.spyOn(console, "error").mockReturnValue()
afterEach(() => {
  output.mockClear()
  vi.unstubAllEnvs()
})

const run = (error: HTTPError, req: Request) => handle(error, { req })

const lines = () => output.mock.calls.map(([line]) => JSON.parse(String(line)))

test.each([500, 502, 503])(
  "logs status %d without secrets, cookies or query strings",
  (status) => {
    const request = new Request(
      "https://app.test/dashboard?token=secret-query",
      {
        method: "POST",
        headers: {
          Cookie: "web=secret-cookie",
          Authorization: "Bearer secret-auth",
        },
        body: "secret-body",
      }
    )
    const error = new HTTPError("Bad Gateway", {
      status,
      cause: new TypeError("fetch failed"),
    })
    run(error, request)

    expect(lines()).toMatchObject([
      {
        kind: "route",
        method: "POST",
        path: "/dashboard",
        name: "HTTPError",
        message: "Bad Gateway",
        cause: "TypeError: fetch failed",
      },
    ])
    const written = output.mock.calls.map(([line]) => String(line)).join("\n")
    expect(written).not.toContain("secret")
    expect(written).not.toContain("token=")
  }
)

test.each([400, 404])("does not log status %d", (status) => {
  const request = new Request("https://app.test/missing?token=secret")
  run(new HTTPError("Not found", { status }), request)
  expect(output).not.toHaveBeenCalled()
})

test("logs 502 and returns the error page for a browser in production", () => {
  vi.stubEnv("PROD", true)
  const request = new Request("https://app.test/dashboard?token=secret", {
    headers: { Accept: "text/html", Cookie: "web=secret" },
  })
  const response = run(new HTTPError("Bad Gateway", { status: 502 }), request)

  expect(output).toHaveBeenCalledOnce()
  if (!(response instanceof Response)) {
    throw new Error("Expected a Response")
  }
  expect(response.status).toBe(502)
  expect(response.headers.get("content-type")).toContain("text/html")
})
