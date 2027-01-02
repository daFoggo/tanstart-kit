import { execFileSync, spawnSync } from "node:child_process"
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, beforeEach, expect, test } from "vite-plus/test"

let kit = ""
const git = (...args: string[]) =>
  execFileSync("git", ["-C", kit, ...args], { encoding: "utf8" })
const write = (path: string, text: string) => {
  writeFileSync(join(kit, path), text)
}
const reset = (...options: string[]) =>
  spawnSync("node", [join(kit, "apps/site/reset.ts"), ...options], {
    cwd: tmpdir(),
    encoding: "utf8",
  })

beforeEach(() => {
  kit = mkdtempSync(join(tmpdir(), "reset-"))
  mkdirSync(join(kit, "apps/site"), { recursive: true })
  mkdirSync(join(kit, ".github/workflows"), { recursive: true })
  copyFileSync("reset.ts", join(kit, "apps/site/reset.ts"))
  write(".github/workflows/reset.yml", "")
  write(".gitignore", "node_modules\n")
  write("pnpm-workspace.yaml", "packages: [apps/*]\n")
  write(
    "package.json",
    '{\n  "type": "module",\n  "scripts": {\n    "reset-project": "node apps/site/reset.ts",\n    "knip": "knip"\n  }\n}\n'
  )
  git("init", "-q")
  git("config", "core.autocrlf", "false")
  git("add", ".")
  git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@example.com",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "-m",
    "kit"
  )
})

afterEach(() => {
  rmSync(kit, { recursive: true, force: true })
})

test("removes the website and its lines, from any folder", () => {
  const { status, stdout, stderr } = reset()
  expect(stderr).toBe("")
  expect(status).toBe(0)
  expect(existsSync(join(kit, "apps/site"))).toBe(false)
  expect(existsSync(join(kit, ".github/workflows/reset.yml"))).toBe(false)
  expect(readFileSync(join(kit, "package.json"), "utf8")).toBe(
    '{\n  "type": "module",\n  "scripts": {\n    "knip": "knip"\n  }\n}\n'
  )
  expect(stdout).toContain("Next:")
}, 60_000)

test.each([
  [
    "work is not committed",
    () => {
      write("mine.txt", "mine")
    },
    "not committed",
  ],
  [
    "the workflow is missing",
    () => {
      git("rm", "-q", ".github/workflows/reset.yml")
    },
    "reset.yml is not here",
  ],
  [
    "package.json has no such line",
    () => {
      write("package.json", "{}\n")
    },
    "package.json needs a line",
  ],
])("changes nothing when %s", (_, change, reason) => {
  change()
  const before = git("status", "--porcelain")
  const { status, stderr } = reset()
  expect(status).toBe(1)
  expect(stderr).toContain(reason)
  expect(stderr).toContain("Nothing was changed.")
  expect(git("status", "--porcelain")).toBe(before)
})

test("--force takes uncommitted work along, and a misspelled option stops", () => {
  write("mine.txt", "mine")
  expect(reset("--forse").stderr).toContain("no option --forse")
  expect(reset("--force").status).toBe(0)
  expect(readFileSync(join(kit, "mine.txt"), "utf8")).toBe("mine")
}, 60_000)
