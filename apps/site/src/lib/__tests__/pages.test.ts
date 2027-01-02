import { expect, test } from "vite-plus/test"

import { lastPage } from "../pages"

test.each([
  [0, 1],
  [10, 1],
  [11, 2],
])("%i rows end on page %i", (total, page) => {
  expect(lastPage(total)).toBe(page)
})
