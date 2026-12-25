import { beforeEach, expect, test, vi } from "vite-plus/test"

import { DISPLAY_NAME_MAX } from "../schemas"
import { readDisplayName } from "../server"

const getCookie = vi.hoisted(() => vi.fn<(name: string) => unknown>())
vi.mock("@tanstack/react-start/server", () => ({
  getCookie,
  setCookie: vi.fn<() => void>(),
  setResponseHeader: vi.fn<() => void>(),
}))
beforeEach(() => {
  getCookie.mockReset()
})

test.each([
  ["Lan", "Lan"],
  ["", null],
  ["x".repeat(DISPLAY_NAME_MAX + 1), null],
  [undefined, null],
])("reads the cookie %j as %j", (cookie, name) => {
  getCookie.mockReturnValue(cookie)
  expect(readDisplayName()).toBe(name)
})
