import { expect, test } from "vite-plus/test"

import { formatDate } from "../format-date"

test("a project made early in the morning has the date of that morning", () => {
  expect(formatDate("2026-12-27T23:30:00Z")).toBe("Dec 28, 2026")
})
