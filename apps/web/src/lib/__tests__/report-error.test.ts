import { beforeEach, expect, test, vi } from "vite-plus/test"

import { receiveBrowserError } from "../browser-errors.server"

const send = vi.fn<typeof fetch>()
vi.stubGlobal("fetch", send)
vi.stubGlobal("location", { pathname: "/a" })
beforeEach(() => {
  vi.resetModules()
  send.mockReset().mockResolvedValue(new Response())
})
const load = async () => ({
  ...(await import("../report-error")),
  ...(await import("../api-error")),
})

test("leaves out what the server wrote already", async () => {
  const { reportError, ApiError } = await load()
  reportError(new ApiError(500))
  reportError("not an error")
  expect(send).not.toHaveBeenCalled()
})

test("sends one error once, and at most 5 for each page load", async () => {
  const { reportError } = await load()
  const error = new Error("again")
  reportError(error)
  reportError(error)
  expect(send).toHaveBeenCalledOnce()
  for (let count = 0; count < 6; count += 1) reportError(new Error("more"))
  expect(send).toHaveBeenCalledTimes(5)
})

test("shortens a long error to what the server accepts", async () => {
  const { reportError } = await load()
  vi.spyOn(console, "error").mockReturnValue()
  const error = new Error("m".repeat(9000))
  error.name = "n".repeat(9000)
  reportError(error)
  const body = await new Response(send.mock.calls[0]?.[1]?.body).text()
  const answer = await receiveBrowserError(
    new Request("https://app.test/api/browser-errors", {
      method: "POST",
      headers: {
        "Sec-Fetch-Site": "same-origin",
        "Content-Length": String(body.length),
      },
      body,
    })
  )
  expect(answer.status).toBe(204)
})

test("reports the errors of later pages, not those of the first", async () => {
  const { createErrorWatcher } = await load()
  const watch = createErrorWatcher()
  const first = { error: new Error("the server wrote it") }
  watch([{ error: undefined }, first])
  watch([{ error: undefined }, { ...first }])
  expect(send).not.toHaveBeenCalled()
  watch([{ error: undefined }, { error: new Error("new") }])
  expect(send).toHaveBeenCalledOnce()
})
