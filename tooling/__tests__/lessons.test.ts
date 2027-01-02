import { existsSync, readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const text = readFileSync("docs/sdlc/lessons.md", "utf8")
const causes = new Set(
  [...text.matchAll(/^- `([\w-]+)`: /gm)].map(([, name]) => name)
)
const lessons = text.split("\n").filter((line) => /^- \d/.test(line))

const appOf = (path: string) => /^apps\/[^/]+/.exec(path)?.[0] ?? "."

const causeOf = (lesson: string) =>
  /^- \d{4}-\d\d-\d\d `([\w-]+)` /.exec(lesson)?.[1]

test("every lesson names a cause of the list", () => {
  expect(lessons.length).toBeGreaterThan(30)
  expect(lessons.filter((line) => !causes.has(causeOf(line)))).toEqual([])
})

test("every lesson names its guard or none, and the guard exists unless its app was removed", () => {
  const guards = lessons.map((lesson) => lesson.split("| guard: ")[1] ?? "")
  expect(guards.filter((guard) => !guard)).toEqual([])
  const paths = guards.flatMap((guard) =>
    [...guard.matchAll(/`([\w.-]+\/[^`]+)`/g)].map(([, path = ""]) => path)
  )
  expect(
    paths.filter((path) => existsSync(appOf(path)) && !existsSync(path))
  ).toEqual([])
})
