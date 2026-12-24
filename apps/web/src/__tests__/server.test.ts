import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import type { AnyRouter } from "@tanstack/react-router"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import { ForbiddenError } from "@/lib/forbidden"
import { getUrlOrigin } from "@/paraglide/runtime"
import server from "../server"

type Render = (context: { request: Request; router?: AnyRouter }) => unknown

const current = vi.hoisted((): { router?: AnyRouter } => ({}))
const setResponseStatus = vi.hoisted(() => vi.fn<(code: number) => void>())
const renderPage = vi.hoisted(() => vi.fn<() => string>(() => "page"))
vi.mock("@/env.server", () => ({ env: { APP_URL: "https://app.test" } }))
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

test("answers 403 when the page itself is refused", async () => {
  await render(() => {
    throw new ForbiddenError()
  })
  expect(setResponseStatus).toHaveBeenCalledExactlyOnceWith(403)
})

test("keeps the status when only a side query is refused", async () => {
  await render(async () => {
    await Promise.reject(new ForbiddenError()).catch(() => {})
  })
  expect(setResponseStatus).not.toHaveBeenCalled()
})
