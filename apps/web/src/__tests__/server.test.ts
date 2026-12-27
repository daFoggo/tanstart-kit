import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import type { AnyRouter } from "@tanstack/react-router"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import { ApiError } from "@workspace/core/errors/api-error"
import { getUrlOrigin } from "@/paraglide/runtime"
import server from "../server"

type Render = (context: { request: Request; router?: AnyRouter }) => unknown

const current = vi.hoisted((): { router?: AnyRouter } => ({}))
const setResponseStatus = vi.hoisted(() => vi.fn<(code: number) => void>())
const renderPage = vi.hoisted(() => vi.fn<() => string>(() => "page"))
vi.mock("@/env.server", () => ({ appUrl: "https://app.test" }))
vi.mock("@tanstack/react-start/server", () => ({
  createStartHandler: (callback: Render) => (request: Request) =>
    callback({ request, router: current.router }),
  defaultStreamHandler: renderPage,
  setResponseStatus,
}))
vi.mock("@tanstack/react-start/server-entry", () => ({
  createServerEntry: (entry: unknown) => entry,
}))

const output = vi.spyOn(console, "error").mockReturnValue()
beforeEach(() => {
  output.mockClear()
  setResponseStatus.mockClear()
})

async function load(loader: () => unknown) {
  const router = createRouter({
    routeTree: createRootRoute({ loader }),
    history: createMemoryHistory(),
    isServer: true,
  })
  await router.load()
  return router
}

async function render(loader: () => unknown) {
  current.router = await load(loader)
  const request = new Request("https://app.test/")
  expect(await server.fetch(request)).toBe("page")
}

test.each(["//", "///", "//evil.test/"])(
  "answers %s from our own origin",
  async (path) => {
    current.router = await load(() => {})
    renderPage.mockImplementationOnce(getUrlOrigin)
    const request = new Request(`https://app.test${path}`)
    expect(await server.fetch(request)).toBe("https://app.test")
  }
)

test("writes one line for a loader that fails", async () => {
  await render(() => {
    throw new Error("boom")
  })
  expect(output).toHaveBeenCalledOnce()
  expect(JSON.parse(String(output.mock.calls[0]?.[0]))).toMatchObject({
    kind: "loader",
    message: "boom",
  })
  expect(setResponseStatus).not.toHaveBeenCalled()
})

test.each([403, 503])(
  "answers %d when the page fails with it",
  async (status) => {
    await render(() => {
      throw new ApiError(status)
    })
    expect(setResponseStatus).toHaveBeenCalledExactlyOnceWith(status)
  }
)

test("keeps the status when only a side query is refused", async () => {
  await render(async () => {
    await Promise.reject(new ApiError(403)).catch(() => {})
  })
  expect(setResponseStatus).not.toHaveBeenCalled()
})

async function openPage() {
  const request = new Request("https://app.test/", {
    headers: { Accept: "text/html" },
  })
  return (await server.fetch(request)).text()
}

test("a repeated error shows the reference that is in the log", async () => {
  vi.stubEnv("DEV", false)
  const error = new Error("chunk does not load")
  renderPage.mockImplementation(() => {
    throw error
  })
  current.router = await load(() => {})
  const pages = [await openPage(), await openPage()]
  renderPage.mockImplementation(() => "page")
  vi.unstubAllEnvs()

  expect(output).toHaveBeenCalledOnce()
  const { requestId } = JSON.parse(String(output.mock.calls[0]?.[0]))
  for (const page of pages) expect(page).toContain(requestId)
})
