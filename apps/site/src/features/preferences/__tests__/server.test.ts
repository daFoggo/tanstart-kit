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
  ["u1 Lan", "Lan"],
  ["u1 Lan Nguyễn", "Lan Nguyễn"],
  ["u2 Lan", null],
  ["Lan", null],
  ["u1 ", null],
  [`u1 ${"x".repeat(DISPLAY_NAME_MAX + 1)}`, null],
  [undefined, null],
])("for the user u1 the cookie %j holds the name %j", (cookie, name) => {
  getCookie.mockReturnValue(cookie)
  expect(readDisplayName("u1")).toBe(name)
})
