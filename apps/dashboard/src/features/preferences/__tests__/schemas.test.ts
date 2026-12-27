import { expect, test } from "vite-plus/test"

import { DISPLAY_NAME_MAX, displayNameSchema } from "../schemas"

test.each([
  ["  Lan  ", "Lan"],
  ["   ", ""],
])("reads %j as %j", (text, name) => {
  expect(displayNameSchema.parse(text)).toBe(name)
})

test("rejects a name that is too long", () => {
  const name = "a".repeat(DISPLAY_NAME_MAX + 1)
  expect(displayNameSchema.safeParse(name).success).toBe(false)
})
