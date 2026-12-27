import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { applyTheme } from "../theme"

const root = document.documentElement

beforeEach(() => {
  sessionStorage.clear()
  root.className = "other"
})
afterEach(() => {
  vi.restoreAllMocks()
})

test("a chosen theme stays on the next page of the same tab", () => {
  applyTheme("?client_id=web&theme=dark")
  expect(root.className).toBe("other dark")
  root.className = "other"
  applyTheme("?execution=1")
  expect(root.className).toBe("other dark")
})

test("system forgets an earlier choice", () => {
  applyTheme("?theme=dark")
  applyTheme("?theme=system")
  expect(root.className).toBe("other")
  applyTheme("")
  expect(root.className).toBe("other")
})

test.each(["", "?theme=red", "?theme="])(
  "%j in a new tab follows the device",
  (search) => {
    applyTheme(search)
    expect(root.className).toBe("other")
  }
)

test("a browser that blocks storage still gets the theme", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("blocked", "SecurityError")
  })
  applyTheme("?theme=light")
  expect(root.className).toBe("other light")
})
