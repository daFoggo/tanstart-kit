import { expect, test } from "vite-plus/test"

import { initial } from "../initial"

test.each([
  ["lan", "L"],
  ["a\u0302n", "A\u0302"],
  ["👩‍💻 Lan", "👩‍💻"],
  ["", undefined],
])("the initial of %j is a whole character", (name, first) => {
  expect(initial(name)).toBe(first)
})
