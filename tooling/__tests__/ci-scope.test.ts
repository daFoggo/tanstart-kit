import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import { buildsImages, scopeOf } from "../ci-scope"

const code = ["docs/ui.md", "apps/web/src/router.tsx"]
const guides = ["docs/ui.md", "CLAUDE.md"]

function scope({
  event = "push",
  changed = code,
  pullRequest = "",
  headTree = "tree",
  green = [],
}: {
  event?: string
  changed?: string[]
  pullRequest?: string
  headTree?: string
  green?: string[]
}) {
  const answers: Record<string, string> = {
    "commits/new/pulls": pullRequest,
    "git/commits/head": headTree,
  }
  return scopeOf(
    (path) => {
      const [, commit = "", kind = ""] =
        /head_sha=(\w+)&status=success(?:&event=(\w+))?$/.exec(path) ?? []
      return commit
        ? String(
            green.filter((run) => `${run} `.startsWith(`${commit} ${kind}`))
              .length
          )
        : (answers[path] ?? "unknown path")
    },
    { event, base: "base", commit: "new", tree: "tree", changed }
  )
}

test.each([
  [
    "a green pull request had the same files",
    { green: ["head pull_request"], pullRequest: "head" },
    "nothing",
  ],
  [
    "a green pull request had other files",
    { green: ["head pull_request"], pullRequest: "head", headTree: "other" },
    "all",
  ],
  ["the pull request was not green", { pullRequest: "head" }, "all"],
  [
    "only another run of its commit was green",
    { green: ["head push"], pullRequest: "head" },
    "all",
  ],
  ["a push without a pull request", { green: ["base push"] }, "all"],
  [
    "a pull request is never a merge",
    {
      event: "pull_request",
      green: ["head pull_request"],
      pullRequest: "head",
    },
    "all",
  ],
  [
    "guides on a green commit",
    { changed: guides, green: ["base push"] },
    "guides",
  ],
  ["guides on a commit that is red or still runs", { changed: guides }, "all"],
  [
    "a file that only looks like a guide",
    { changed: ["docs/ui.mdx"], green: ["base push"] },
    "all",
  ],
  ["no change that git can name", { changed: [], green: ["base push"] }, "all"],
])("CI tests what is left: %s", (_, push, left) => {
  expect(scope(push)).toBe(left)
})

test.each([
  ["Dockerfile", true],
  [".dockerignore", true],
  ["pnpm-lock.yaml", true],
  ["apps/dashboard/package.json", true],
  ["apps/web/src/server.ts", true],
  ["apps/web/public/favicon.ico", true],
  ["tooling/check-image.sh", true],
  ["packages/auth/src/env.server.ts", true],
  ["packages/core/src/env.server.ts", true],
  ["packages/core/src/request/middleware.ts", true],
  ["apps/dashboard/.env.example", true],
  ["apps/web/src/routes/index.tsx", false],
  ["packages/ui/src/components/button.tsx", false],
  ["docs/operations.md", false],
])("a change of %s builds the images: %s", (path, builds) => {
  expect(buildsImages(["docs/ui.md", path])).toBe(builds)
})

test("images are built when git can name no change", () => {
  expect(buildsImages([])).toBe(true)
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
  expect(steps.filter((step) => step.includes("docker build"))).toSatisfy(
    (images: string[]) =>
      images.every((step) => step.includes("outputs.images == 'true'"))
  )
  const records = steps.find((step) => step.includes("check-sdlc.ts range"))
  expect(records).toBeDefined()
  expect(records).not.toContain("if:")
})
