import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import web from "../../apps/web/project.inlang/settings.json" with { type: "json" }

const ownWords = new Set(["$schema", "error_home", "error_bad_url_text"])

const read = (app: string, locale: string) => {
  const parsed: unknown = JSON.parse(
    readFileSync(`apps/${app}/messages/${locale}.json`, "utf8")
  )
  if (typeof parsed !== "object" || !parsed) throw new Error("not an object")
  return new Map(Object.entries(parsed))
}

test.each(web.locales)("both apps say the same thing in %s", (locale) => {
  const first = read("web", locale)
  const dashboard = read("dashboard", locale)
  const shared = [...first.keys()].filter(
    (key) => dashboard.has(key) && !ownWords.has(key)
  )
  expect(shared.length).toBeGreaterThan(20)
  expect(
    Object.fromEntries(shared.map((key) => [key, dashboard.get(key)]))
  ).toEqual(Object.fromEntries(shared.map((key) => [key, first.get(key)])))
})
