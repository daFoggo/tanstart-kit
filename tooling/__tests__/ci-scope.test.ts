import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import { scopeOf } from "../ci-scope"

test.each([
  ["code", ["docs/ui.md", "apps/web/src/router.tsx"], false, "all"],
  ["no change that git can name", [], false, "all"],
  ["a file that only looks like a guide", ["docs/ui.mdx"], false, "all"],
  ["guides", ["docs/ui.md", "CLAUDE.md"], false, "guides"],
  [
    "what a pull request already tested",
    ["apps/web/src/a.ts"],
    true,
    "nothing",
  ],
])("CI tests what is left: %s", (_, changed, isTested, scope) => {
  expect(scopeOf(changed, isTested)).toBe(scope)
})

test("the slow steps of CI ask for the scope, and the records are always read", () => {
  const steps = readFileSync(
    new URL("../../.github/workflows/ci.yml", import.meta.url),
    "utf8"
  ).split(/\n {6}- /)
  const slow = steps.filter((step) =>
    /docker|playwright install|test:e2e|web build/.test(step)
  )
  expect(slow.length).toBeGreaterThan(4)
  for (const step of slow)
    expect(step).toMatch(
      /if: .*steps\.left\.outputs\.scope (?:== 'all'|!= 'nothing')/
    )
  const records = steps.find((step) => step.includes("check-sdlc.ts range"))
  expect(records).toBeDefined()
  expect(records).not.toContain("if:")
})
