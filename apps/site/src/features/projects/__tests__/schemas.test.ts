import { expect, test } from "vite-plus/test"

import { projectsSearchDefaults } from "../schemas"

test("an address without filters lists the newest projects first", () => {
  expect(projectsSearchDefaults).toEqual({ q: "", sort: "-created", page: 1 })
})
