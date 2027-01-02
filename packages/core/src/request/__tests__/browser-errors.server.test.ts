import {
  afterAll,
  afterEach,
  beforeEach,
  expect,
  test,
  vi,
} from "vite-plus/test"

import { createBrowserErrorHandler } from "../browser-errors.server"

const shared = vi.hoisted(() => ({
  countInMinute: vi.fn<(name: string, minute: number) => Promise<number>>(),
}))
const setting = vi.hoisted(() => ({ isShared: false }))
vi.mock("../../redis.server", () => ({
  get redis() {
    return setting.isShared ? shared : undefined
  },
}))

const receiveBrowserError = createBrowserErrorHandler("browser-errors")

const output = vi.spyOn(console, "error").mockReturnValue()
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.advanceTimersByTime(60_000)
  output.mockClear()
  setting.isShared = false
  shared.countInMinute.mockReset()
})
afterAll(() => {
  vi.useRealTimers()
})

const report = { name: "TypeError", message: "boom", stack: "at x", path: "/a" }
function send(
  body: unknown,
  headers: Record<string, string> = {},
  handler = receiveBrowserError
) {
  const text = JSON.stringify(body)
  return handler(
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
  [413, "x".repeat(16_000), { "Content-Length": "" }],
  [413, "x".repeat(16_000), { "Content-Length": "10" }],
  [400, { ...report, message: "x".repeat(501) }, {}],
  [400, { ...report, path: "https://evil.test/" }, {}],
  [400, "text", {}],
])("answers %d and writes nothing", async (status, body, headers) => {
  expect((await send(body, headers)).status).toBe(status)
  expect(output).not.toHaveBeenCalled()
})

test("takes a report that a proxy sends without its length", async () => {
  expect((await send(report, { "Content-Length": "" })).status).toBe(204)
  expect(lines()).toMatchObject([{ kind: "browser", ...report }])
})

test("refuses a report that ends in the middle of a letter", async () => {
  const request = new Request("https://app.test/api/browser-errors", {
    method: "POST",
    headers: { "Sec-Fetch-Site": "same-origin" },
    body: Buffer.concat([Buffer.from(JSON.stringify(report)), Buffer.of(0xc3)]),
  })
  expect((await receiveBrowserError(request)).status).toBe(400)
})

test("stops reading a report that has no end", async () => {
  let sent = 0
  const body = new ReadableStream({
    pull(controller) {
      sent += 10_000
      controller.enqueue(new Uint8Array(10_000))
    },
    cancel: () => new Promise(() => {}),
  })
  const init = {
    method: "POST",
    headers: { "Sec-Fetch-Site": "same-origin" },
    body,
    duplex: "half",
  }
  const request = new Request("https://app.test/api/browser-errors", init)
  expect((await receiveBrowserError(request)).status).toBe(413)
  expect(sent).toBeLessThan(50_000)
})

test("writes at most 60 a minute", async () => {
  await Promise.all(Array.from({ length: 60 }, () => send(report)))
  expect((await send(report)).status).toBe(429)
  expect(output).toHaveBeenCalledTimes(60)
  vi.advanceTimersByTime(60_000)
  expect((await send(report)).status).toBe(204)
})

test("counts the reports of all instances", async () => {
  setting.isShared = true
  shared.countInMinute.mockResolvedValueOnce(60).mockResolvedValueOnce(61)
  expect((await send(report)).status).toBe(204)
  expect((await send(report)).status).toBe(429)
  expect(shared.countInMinute).toHaveBeenCalledWith(
    "browser-errors",
    expect.any(Number)
  )
})

test("counts under the given counter name", async () => {
  setting.isShared = true
  shared.countInMinute.mockResolvedValueOnce(1)
  const dashboardHandler = createBrowserErrorHandler("dashboard-browser-errors")
  expect((await send(report, {}, dashboardHandler)).status).toBe(204)
  expect(shared.countInMinute).toHaveBeenCalledWith(
    "dashboard-browser-errors",
    expect.any(Number)
  )
})

test("a flood reaches neither the shared count nor the log", async () => {
  setting.isShared = true
  shared.countInMinute.mockRejectedValue(new Error("Redis failed"))
  const answers = await Promise.all(
    Array.from({ length: 200 }, () => send(report))
  )
  expect(answers.filter(({ status }) => status === 204)).toHaveLength(60)
  expect(shared.countInMinute).toHaveBeenCalledTimes(60)
  expect(output.mock.calls.length).toBeLessThanOrEqual(120)
})
