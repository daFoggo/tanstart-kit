import { expect, test, vi } from "vite-plus/test"
import { ApiError } from "@workspace/core/errors/api-error"
import { currentRequest } from "@workspace/core/request/log"

import { optionalUser, requireRole, requireUser } from "../session"

const hasEnded = vi.hoisted(() => vi.fn<() => boolean>(() => false))
vi.mock("../instance.server", () => ({ auth: { hasEnded } }))
const setResponseHeader = vi.hoisted(() =>
  vi.fn<(name: string, value: string) => void>()
)
vi.mock("@tanstack/react-start/server", async (load) => ({
  ...(await load<object>()),
  setResponseHeader,
}))
vi.mock("@workspace/core/env", () => ({ env: {} }))

async function call(roles: string[]) {
  const user = { id: "u1", name: "Lan", email: null, roles }
  const result: unknown = await requireRole("admin").options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: () => "passed",
    context: { session: { provider: "p", user, accessToken: "t" } },
  })
  return result
}

test("lets a user with the role through", async () => {
  await expect(call(["editor", "admin"])).resolves.toBe("passed")
})

test.each([[[]], [["editor"]], [["administrator"]]])(
  "refuses a user with the roles %j",
  async (roles) => {
    await expect(call(roles)).rejects.toEqual(
      new ApiError(403, { code: "role_required", fields: ["admin"] })
    )
  }
)

test("answers 503, not a sign-in, while sessions cannot be read", async () => {
  const result = requireUser.options.server?.({
    // @ts-expect-error -- Start's own result type is internal
    next: () => "passed",
    // @ts-expect-error -- the type after this middleware has a session
    context: { session: "unavailable" },
  })
  await expect(result).rejects.toEqual(new ApiError(503))
})

test.each([
  [{ "X-Return-To": "/vi/projects?page=2" }, "/vi/projects?page=2"],
  [{ "X-Return-To": "//evil.test" }, "/"],
  [{ "X-Return-To": "https://evil.test" }, "/"],
  [{ Accept: "text/html" }, "/projects?page=2"],
  [{}, undefined],
])("a guest who sent %j comes back to %s", async (headers, path) => {
  const request = new Request("https://app.test/projects?page=2", {
    headers: new Headers(Object.entries(headers)),
  })
  const result = currentRequest.run({ id: "one", request }, () =>
    requireUser.options.server?.({
      // @ts-expect-error -- Start's own result type is internal
      next: () => "passed",
      // @ts-expect-error -- the type after this middleware has a session
      context: { session: null },
    })
  )
  await expect(result).rejects.toMatchObject({
    options: { to: "/login", search: { redirect: path } },
  })
})

function callFrom(headers: HeadersInit) {
  setResponseHeader.mockReset()
  const request = new Request("https://app.test/_serverFn/a", { headers })
  const user = { id: "Hồng/1", name: "Hồng", email: null, roles: [] }
  return currentRequest.run({ id: "one", request }, async () => {
    const result: unknown = await optionalUser.options.server?.({
      // @ts-expect-error -- Start's own result type is internal
      next: () => "passed",
      context: { session: { provider: "p", user, accessToken: "t" } },
    })
    return result
  })
}

test.each([[{}], [{ "X-Shown-User": "H%E1%BB%93ng%2F1" }]])(
  "answers a page that sent %j",
  async (headers) => {
    await expect(callFrom(headers)).resolves.toBe("passed")
    expect(setResponseHeader).not.toHaveBeenCalled()
  }
)

test.each(["u2", ""])("refuses a page that shows user '%s'", async (shown) => {
  await expect(callFrom({ "X-Shown-User": shown })).rejects.toEqual(
    new ApiError(409, { code: "other_user" })
  )
  expect(setResponseHeader).toHaveBeenCalledWith("X-Other-User", "1")
})
