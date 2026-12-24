import { expect, test } from "vite-plus/test"

import { safeReturnTo } from "../return-to"

test.each([
  ["/a?b=1#c", "/a?b=1#c"],
  ["//evil.test", "/"],
  [String.raw`/\evil.test`, "/"],
  ["/\t/evil.test", "/"],
  ["/.//evil.test", "/"],
  ["https://evil.test", "/"],
  ["javascript:alert(1)", "/"],
  ["account", "/"],
  ["", "/"],
])("%j returns to %j", (value, expected) => {
  expect(safeReturnTo(value)).toBe(expected)
})
