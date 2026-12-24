import { expect, test } from "vite-plus/test"

import en from "../../messages/en.json"
import settings from "../../project.inlang/settings.json"

const files = import.meta.glob<Record<string, unknown>>(
  "../../messages/*.json",
  { eager: true, import: "default" }
)

test("every language has a file", () => {
  expect(Object.keys(files).toSorted()).toEqual(
    settings.locales.map((locale) => `../../messages/${locale}.json`).toSorted()
  )
})

// why: a missing text falls back to English without an error
test.each(Object.entries(files))("%s has every text", (_file, texts) => {
  expect(Object.keys(texts).toSorted()).toEqual(Object.keys(en).toSorted())
  expect(Object.values(texts)).not.toContain("")
})
