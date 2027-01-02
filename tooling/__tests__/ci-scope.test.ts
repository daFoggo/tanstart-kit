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

const workflow = readFileSync(
  new URL("../../.github/workflows/ci.yml", import.meta.url),
  "utf8"
)
const everyJob = (workflow.split("\njobs:\n")[1] ?? "")
  .split(/^ {2}(?=\w)/m)
  .filter(Boolean)
const nameOf = (job: string) => job.slice(0, job.indexOf(":"))

test("the slow jobs of CI ask for the scope, and the records are always read", () => {
  const slow = everyJob.filter((job) =>
    /docker|playwright install|test:e2e|web build/.test(job)
  )
  expect(slow.length).toBeGreaterThan(1)
  for (const job of slow)
    expect(job).toMatch(/^ {4}if: needs\.scope\.outputs\.scope == 'all'$/m)
  const steps = workflow.split(/\n {6}- /)
  expect(steps.filter((step) => step.includes("docker build"))).toSatisfy(
    (images: string[]) =>
      images.every((step) => step.includes("outputs.images == 'true'"))
  )
  const records = steps.find((step) => step.includes("check-sdlc.ts range"))
  expect(records).toBeDefined()
  expect(records).not.toContain("if:")
})

test("the job `check` is red when any other job is red or cancelled", () => {
  const gate = everyJob.find((job) => nameOf(job) === "check") ?? ""
  const others = everyJob.map(nameOf).filter((name) => name !== "check")
  expect(others.length).toBeGreaterThan(2)
  expect(gate).toContain(`needs: [${others.join(", ")}]`)
  expect(gate).toMatch(/^ {4}if: always\(\)$/m)
  expect(gate).toMatch(
    /- run: exit 1\n {8}if: contains\(needs\.\*\.result, 'failure'\) \|\| contains\(needs\.\*\.result, 'cancelled'\)/
  )
})

test("a job that runs the unit tests has the whole history: tooling/__tests__/start-a-project.test.ts pushes HEAD, which Git refuses from a shallow clone", () => {
  const testing = everyJob.filter((job) => / {6}- run: pnpm test\n/.test(job))
  expect(testing.map(nameOf)).toEqual(["checks"])
  for (const job of testing) expect(job).toMatch(/^ {10}fetch-depth: 0 # .+$/m)
})

test("only the Redis leg names web: the root script may run the tests of every app", () => {
  expect(workflow).toContain("- run: pnpm --filter web test:e2e # two servers")
})
