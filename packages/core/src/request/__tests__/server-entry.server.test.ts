import { beforeEach, expect, test, vi } from "vite-plus/test"

import { createEntry } from "../server-entry.server"

const renderPage = vi.hoisted(() =>
  vi.fn<(request: Request) => Promise<Response>>()
)
vi.mock("../start-handler.server", () => ({ renderPage }))
vi.mock("@tanstack/react-start/server-entry", () => ({
  createServerEntry: (entry: unknown) => entry,
}))

const limit = 2_000_000
const entry = createEntry({
  appUrl: "https://app.test",
  errorPage: () => new Response(null, { status: 500 }),
  paraglideMiddleware: async (_request, render) => render(),
})

let sent = 0
function post(size: number, headers?: HeadersInit, ...pieces: number[]) {
  const sizes = pieces.length ? pieces : [50_000]
  let next = 0
  sent = 0
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        const piece = sizes[next++ % sizes.length] ?? 0
        const chunk = new Uint8Array(Math.min(piece, size - sent)).fill(120)
        sent += chunk.byteLength
        controller.enqueue(chunk)
        if (sent >= size) controller.close()
      },
      cancel: () => new Promise(() => {}),
    },
    { highWaterMark: 0 }
  )
  const init = { method: "POST", headers, body, duplex: "half" }
  return entry.fetch(new Request("https://app.test/save", init))
}

beforeEach(() => {
  renderPage.mockReset()
  renderPage.mockImplementation(
    async (request) => new Response(String((await request.text()).length))
  )
})

test.each([
  ["with its length", { "Content-Length": String(limit) }],
  ["in chunks", undefined],
])("a body of 2 MB %s arrives whole", async (_name, headers) => {
  expect(await (await post(limit, headers)).text()).toBe(String(limit))
})

test.each([
  ["of 256 bytes, the last one shorter", [256]],
  ["large and short in turns", [50_000, 10, 10, 10]],
])("a body of 2 MB in pieces %s arrives whole", async (_name, sizes) => {
  const response = await post(limit, undefined, ...sizes)
  expect(await response.text()).toBe(String(limit))
})

test("refuses a body by its length without reading it", async () => {
  const headers = { "Content-Length": String(limit + 1) }
  expect((await post(limit + 1, headers)).status).toBe(413)
  expect(sent).toBe(0)
  expect(renderPage).not.toHaveBeenCalled()
})

test("stops reading a body in chunks at the limit", async () => {
  expect((await post(limit * 6)).status).toBe(413)
  expect(sent).toBeLessThan(limit * 1.2)
  expect(renderPage).not.toHaveBeenCalled()
})

test.each([
  ["with its length", { "Content-Length": "100000" }],
  ["in chunks", undefined],
])("refuses a body in very many pieces %s", async (_name, headers) => {
  expect((await post(100_000, headers, 1)).status).toBe(413)
  expect(sent).toBeLessThan(10_000)
  expect(renderPage).not.toHaveBeenCalled()
})

test("a visitor who leaves in the middle of a body causes no error", async () => {
  const body = new ReadableStream({
    pull(controller) {
      controller.error(new Error("aborted"))
    },
  })
  const init = { method: "POST", body, duplex: "half" }
  const request = new Request("https://app.test/save", init)
  expect((await entry.fetch(request)).status).toBe(400)
  expect(renderPage).not.toHaveBeenCalled()
})
