import { expect, test } from "vite-plus/test"

import { DISPLAY_NAME_MAX, displayNameSchema } from "../schemas"

test("trims the display name", () => {
  expect(displayNameSchema.parse("  Lan  ")).toBe("Lan")
})

test.each(["", "   ", "a".repeat(DISPLAY_NAME_MAX + 1)])(
  "rejects %j",
  (name) => {
    expect(displayNameSchema.safeParse(name).success).toBe(false)
  }
)
