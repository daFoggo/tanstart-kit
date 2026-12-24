import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { receiveBrowserError } from "../browser-errors.server"

const output = vi.spyOn(console, "error").mockReturnValue()
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  // why: the limit counts per minute, and each test starts a new one
  vi.advanceTimersByTime(60_000)
  output.mockClear()
})

const report = { name: "TypeError", message: "boom", stack: "at x", path: "/a" }
function send(body: unknown, headers: Record<string, string> = {}) {
  const text = JSON.stringify(body)
  return receiveBrowserError(
    new Request("https://app.test/api/browser-errors", {
      method: "POST",
      headers: {
        "Sec-Fetch-Site": "same-origin",
        "Content-Length": String(text.length),
        ...headers,
      },
      body: text,
    })
  )
}
const lines = () => output.mock.calls.map(([line]) => JSON.parse(String(line)))

test("writes the error of a page", async () => {
  expect((await send(report)).status).toBe(204)
  expect(lines()).toMatchObject([{ kind: "browser", ...report }])
})

test("hides the text that a SyntaxError quotes", async () => {
  const message = `Unexpected token 'l', "lan@exampl"...`
  await send({
    ...report,
    name: "SyntaxError",
    message,
    stack: `SyntaxError: ${message} at x`,
  })
  expect(lines()).toMatchObject([{ name: "SyntaxError" }])
  expect(output.mock.calls.join()).not.toContain("lan@")
})

test.each([
  [403, report, { "Sec-Fetch-Site": "cross-site" }],
  [413, report, { "Content-Length": "16001" }],
  [413, report, { "Content-Length": "" }],
  [400, { ...report, message: "x".repeat(501) }, {}],
  [400, { ...report, path: "https://evil.test/" }, {}],
  [400, "text", {}],
])("answers %d and writes nothing", async (status, body, headers) => {
  expect((await send(body, headers)).status).toBe(status)
  expect(output).not.toHaveBeenCalled()
})

test("writes at most 60 a minute", async () => {
  await Promise.all(Array.from({ length: 60 }, () => send(report)))
  expect((await send(report)).status).toBe(429)
  expect(output).toHaveBeenCalledTimes(60)
  vi.advanceTimersByTime(60_000)
  expect((await send(report)).status).toBe(204)
})
