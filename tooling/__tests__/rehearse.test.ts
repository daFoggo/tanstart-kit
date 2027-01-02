import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import {
  browserRuns,
  cpus,
  dockerfile,
  filesIn,
  readWorkflow,
  specsToRun,
  steps,
} from "../rehearse"

const workflow = readFileSync(
  new URL("../../.github/workflows/ci.yml", import.meta.url),
  "utf8"
)
const lockfile = "  '@playwright/test@1.66.1':\n    resolution: {}\n"

test("a rehearsal runs what the job `checks` of CI runs", () => {
  expect(readWorkflow(workflow, lockfile).checks).toEqual([
    "pnpm audit --prod",
    "pnpm check",
    "pnpm knip",
    "pnpm test",
  ])
})

test("the browser image is the one of CI, else that of the installed Playwright", () => {
  expect(readWorkflow(workflow, lockfile).image).toBe(
    "mcr.microsoft.com/playwright:v1.66.1-noble"
  )
  const named = `image: mcr.microsoft.com/playwright:v1.0.0-noble\n${workflow}`
  expect(readWorkflow(named, lockfile).image).toBe(
    "mcr.microsoft.com/playwright:v1.0.0-noble"
  )
})

test.each([
  ["no job `checks`", "jobs:\n  check:\n    steps:\n      - run: pnpm test\n"],
  ["no lockfile version", workflow],
])("a rehearsal stops with %s", (name, text) => {
  expect(() =>
    readWorkflow(text, name === "no lockfile version" ? "" : lockfile)
  ).toThrow(/ci\.yml|Playwright/)
})

test("the image has the Node of .nvmrc and the pnpm of package.json", () => {
  const text = dockerfile("browsers:1", "26\n", "pnpm@12.31.0")
  expect(text).toContain("FROM node:26-bookworm-slim AS node")
  expect(text).toContain("FROM browsers:1")
  expect(text).toContain("npm install --global pnpm@12.31.0")
})

const playwright = (app: string) =>
  `pnpm --filter ./apps/${app} exec playwright test --workers=3 --repeat-each=3`

test.each([
  ["no e2e file", [], [], []],
  [
    "the files of one app together",
    ["apps/web/e2e/a.spec.ts", "apps/web/e2e/b.spec.ts"],
    [`${playwright("web")} e2e/a.spec.ts e2e/b.spec.ts`],
    [],
  ],
  [
    "each app by its own folder, whatever it is called",
    ["apps/web/e2e/a.spec.ts", "apps/other/e2e/c.spec.ts"],
    [
      `${playwright("web")} e2e/a.spec.ts`,
      `${playwright("other")} e2e/c.spec.ts`,
    ],
    [],
  ],
  [
    "what needs Keycloak or Redis is left to CI",
    [
      "apps/web/e2e/keycloak-pages.spec.ts",
      "apps/web/e2e/redis.spec.ts",
      "apps/web/e2e/a.spec.ts",
    ],
    [`${playwright("web")} e2e/a.spec.ts`],
    ["apps/web/e2e/keycloak-pages.spec.ts", "apps/web/e2e/redis.spec.ts"],
  ],
])("browsers: %s", (_, specs, runs, left) => {
  expect(browserRuns(specs)).toEqual({ runs, left })
})

const run = (commands: string[]) =>
  spawnSync("bash", ["-s"], {
    input: steps(commands),
    encoding: "utf8",
    env: { ...process.env, INNER: steps(["true"]) },
  })

test.skipIf(process.platform === "win32")(
  "every step runs, and one that failed fails the rehearsal",
  () => {
    const red = run(["echo fault; false", "cat", "true"])
    expect(red.status).toBe(1)
    expect(red.stdout.replaceAll(/\d+ s/g, "0 s")).toBe(
      "FAILED  0 s  echo fault; false\nfault\nok      0 s  cat\nok      0 s  true\n"
    )
    expect(run(["cat", "true"]).status).toBe(0)
  }
)

test.skipIf(process.platform === "win32")(
  "a rehearsal inside a step leaves the log of that step whole",
  () => {
    const { stdout } = run(['echo fault; bash -c "$INNER"; false'])
    expect(stdout.split("\n").slice(1, 3)).toEqual([
      "fault",
      expect.stringMatching(/^ok .* true$/),
    ])
  }
)

test.each([
  [16, 4],
  [4, 4],
  [2, 2],
])("Docker with %s processors gives the rehearsal %s", (has, takes) => {
  expect(cpus(has)).toBe(takes)
})

test("a changed e2e file that needs Redis is named as left to CI", () => {
  const specs = ["apps/web/e2e/a.spec.ts", "apps/web/e2e/redis.spec.ts"]
  const asked = specsToRun(specs, [], () => [])
  expect(asked).toEqual([])
  const found = specsToRun(specs, [], (_, env) =>
    env["E2E_REDIS"] ? ["redis.spec.ts"] : ["a.spec.ts"]
  )
  expect(browserRuns(found).left).toEqual(["apps/web/e2e/redis.spec.ts"])
  expect(found).toHaveLength(2)
})

test("the changed files are found in a list with and without projects", () => {
  expect(
    filesIn(
      "Listing tests:\n  [chromium] › a.spec.ts:1:1 › x\n  b.spec.ts:2:1 › y\n  b.spec.ts:3:1 › see › c.spec.ts:1\nTotal: 3 tests in 2 files\n"
    )
  ).toEqual(["a.spec.ts", "b.spec.ts", "b.spec.ts"])
})
