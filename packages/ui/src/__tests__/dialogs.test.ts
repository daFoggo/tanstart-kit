import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

test.each(["dialog", "alert-dialog"])("a tall %s scrolls", (name) => {
  const file = new URL(`../components/${name}.tsx`, import.meta.url)
  const box = readFileSync(file, "utf8")
    .split("\n")
    .find((line) => line.includes("fixed top-1/2 left-1/2"))
  expect(box?.split(/[\s"]+/)).toEqual(
    expect.arrayContaining([
      "max-h-[calc(100dvh-2rem)]",
      "overflow-y-auto",
      "overscroll-contain",
    ])
  )
})
