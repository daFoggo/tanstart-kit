import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import type { AnyRouter } from "@tanstack/react-router"
import { beforeEach, expect, test, vi } from "vite-plus/test"

import { ForbiddenError } from "@/lib/forbidden"
import server from "../server"

type Render = (context: { request: Request; router: AnyRouter }) => unknown

const setResponseStatus = vi.hoisted(() => vi.fn<(code: number) => void>())
vi.mock("@/env.server", () => ({ env: {} }))
vi.mock("@tanstack/react-start/server", () => ({
  createStartHandler: (callback: Render) => callback,
  defaultStreamHandler: () => "page",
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

async function render(loader: () => unknown) {
  const router = createRouter({
    routeTree: createRootRoute({ loader }),
    history: createMemoryHistory(),
    isServer: true,
  })
  await router.load()
  const request = new Request("https://app.test/")
  // @ts-expect-error -- the mocked entry takes the render context
  expect(await server.fetch({ request, router })).toBe("page")
}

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
