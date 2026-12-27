import { beforeEach, expect, test, vi } from "vite-plus/test"

import { ConnectionError, answeredByUs } from "../../errors/api-error"
import { fetchServerFn, otherUserHeader } from "../server-fn-fetch"

const send = vi.fn<typeof fetch>()
const browser = { onLine: true }
vi.stubGlobal("fetch", send)
vi.stubGlobal("navigator", browser)
const reload = vi.fn<() => void>()
vi.stubGlobal("location", {
  pathname: "/vi/projects",
  search: "?page=2",
  reload,
})
const shell: { user?: string } = {}
vi.stubGlobal("document", {
  querySelector: () => (shell.user === undefined ? null : { dataset: shell }),
})
beforeEach(() => {
  send.mockReset()
  browser.onLine = true
  delete shell.user
  reload.mockReset()
})

const ours = { ...answeredByUs, "Content-Type": "application/json" }
const call = (init: RequestInit = {}) => fetchServerFn("/_serverFn/a", init)

test("passes our own answers on, also a failed one", async () => {
  send.mockResolvedValue(new Response("{}", { status: 500, headers: ours }))
  const response = await call()
  expect(response.status).toBe(500)
  expect(await response.text()).toBe("{}")
})

test.each([
  ["a page of a proxy", 502, "text/html", 502],
  ["JSON of a proxy", 502, "application/json", 502],
  ["a refusal of a proxy", 413, "text/html", 413],
  ["the sign-in page of a wifi", 200, "text/html", 502],
])("%s is an error without its text", async (_name, status, type, expected) => {
  send.mockResolvedValue(
    new Response("secret", { status, headers: { "Content-Type": type } })
  )
  const error: unknown = await call().catch((thrown: unknown) => thrown)
  expect(error).toBeInstanceOf(ConnectionError)
  expect(error).toMatchObject({ status: expected, wasOffline: false })
  expect(String(error)).not.toContain("secret")
})

test.each([true, false])(
  "a failed connection remembers onLine %s from before",
  async (onLine) => {
    browser.onLine = onLine
    send.mockImplementation(() => {
      browser.onLine = !onLine
      return Promise.reject(new TypeError("Failed to fetch"))
    })
    await expect(call()).rejects.toMatchObject({
      name: "ConnectionError",
      status: 0,
      wasOffline: !onLine,
    })
  }
)

test("an answer that breaks off is a failed connection", async () => {
  const body = new ReadableStream({
    pull(controller) {
      controller.error(new TypeError("network error"))
    },
  })
  send.mockResolvedValue(new Response(body, { headers: ours }))
  await expect(call()).rejects.toMatchObject({ status: 0 })
})

test("a cancelled call stays a cancelled call", async () => {
  const visit = new AbortController()
  visit.abort()
  send.mockRejectedValue(visit.signal.reason)
  await expect(call({ signal: visit.signal })).rejects.toBe(visit.signal.reason)
})

test("every call says which page it comes from", async () => {
  send.mockImplementation(() =>
    Promise.resolve(new Response("{}", { headers: ours }))
  )
  await call({ method: "GET" })
  await call({ method: "POST", headers: { Accept: "text/plain" } })
  const [read, write] = send.mock.calls.map(([, init]) =>
    Object.fromEntries(new Headers(init?.headers))
  )
  expect(read).toEqual({ "x-return-to": "/vi/projects?page=2" })
  expect(write).toEqual({
    accept: "text/plain",
    "x-return-to": "/vi/projects?page=2",
  })
})

test("a call names the person whose page is on the screen", async () => {
  shell.user = "Hồng/1"
  send.mockResolvedValue(new Response("{}", { headers: ours }))
  await call()
  const headers = new Headers(send.mock.calls[0]?.[1]?.headers)
  expect(headers.get("x-shown-user")).toBe("H%E1%BB%93ng%2F1")
  expect(reload).not.toHaveBeenCalled()
})

test("a page of another person loads again and gets no answer", async () => {
  send.mockResolvedValue(
    new Response("{}", {
      status: 409,
      headers: { ...ours, [otherUserHeader]: "1" },
    })
  )
  const settled = vi.fn<() => void>()
  void call().finally(settled)
  await vi.waitFor(() => {
    expect(reload).toHaveBeenCalledOnce()
  })
  expect(settled).not.toHaveBeenCalled()
})
