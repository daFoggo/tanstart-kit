import { beforeEach, expect, test, vi } from "vite-plus/test"

import { readTheme } from "../server"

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
  ["dark", "dark"],
  ["light", "light"],
  ["<script>", "system"],
  ["", "system"],
  [undefined, "system"],
])("reads the cookie %j as %s", (cookie, theme) => {
  getCookie.mockReturnValue(cookie)
  expect(readTheme()).toBe(theme)
})
