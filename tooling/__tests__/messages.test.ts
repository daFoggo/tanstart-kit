import { globSync, readFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"

import { expect, test } from "vite-plus/test"

const shared = "packages/core/messages"
const ownWords = ["error_bad_url_text", "error_home"]
const settings = globSync("apps/*/project.inlang/settings.json")
const folders = settings.map((file) => join(dirname(file), "../messages"))

function readObject(file: string) {
  const parsed: unknown = JSON.parse(readFileSync(file, "utf8"))
  if (typeof parsed !== "object" || !parsed) throw new Error("not an object")
  return new Map<string, unknown>(Object.entries(parsed))
}

function readTexts(folder: string, locale: string) {
  const texts = readObject(join(folder, `${locale}.json`))
  texts.delete("$schema")
  return texts
}

test.each(settings)("%s reads the shared texts and its own", (file) => {
  const project = readObject(file)
  expect(project.get("plugin.inlang.messageFormat")).toEqual({
    pathPattern: [`../../${shared}/{locale}.json`, "./messages/{locale}.json"],
  })
  const locales = [project.get("locales")].flat()
  for (const folder of [shared, join(dirname(file), "../messages")]) {
    const files = globSync("*.json", { cwd: folder })
    expect(files.map((name) => basename(name, ".json")).toSorted()).toEqual(
      locales.map(String).toSorted()
    )
  }
})

const files = [shared, ...folders].flatMap((folder) => {
  const names = globSync("*.json", { cwd: folder }).map((name) =>
    basename(name, ".json")
  )
  const [first = ""] = names
  return names.map((name) => [folder, name, first] as const)
})

test.each(files)("%s has in %s every text of %s", (folder, locale, first) => {
  const texts = readTexts(folder, locale)
  expect([...texts.keys()].toSorted()).toEqual(
    [...readTexts(folder, first).keys()].toSorted()
  )
  expect([...texts.values()]).not.toContain("")
})

const locales = globSync("*.json", { cwd: shared }).map((name) =>
  basename(name, ".json")
)

test.each(locales)("no text stands in two places in %s", (locale) => {
  const apps = folders.map((folder) => readTexts(folder, locale))
  const inShared = [...readTexts(shared, locale).keys()]
  expect(inShared.length).toBeGreaterThan(20)
  for (const app of apps) {
    expect(inShared.filter((key) => app.has(key))).toEqual([])
  }
  const keys = apps.flatMap((app) => [...app.keys()])
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index)
  expect([...new Set(repeated)].toSorted()).toEqual(ownWords)
  for (const key of ownWords) {
    const texts = apps.map((app) => app.get(key))
    expect(new Set(texts).size).toBe(texts.length)
  }
})
