import { expect, test } from "vite-plus/test"

import { usersSearchDefaults } from "../schemas"

test("an address without a page opens the first one", () => {
  expect(usersSearchDefaults).toEqual({ page: 1 })
})
