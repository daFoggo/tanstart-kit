import { execFileSync, spawnSync } from "node:child_process"
import {
  chmodSync,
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

let folder = ""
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
  folder = mkdtempSync(join(tmpdir(), "reset-"))
  kit = join(folder, "kit")
  mkdirSync(join(kit, "apps/site"), { recursive: true })
  mkdirSync(join(kit, ".github/workflows"), { recursive: true })
  copyFileSync(
    join(import.meta.dirname, "../reset.ts"),
    join(kit, "apps/site/reset.ts")
  )
  write(".github/workflows/reset.yml", "")
  mkdirSync(join(kit, "apps/web"))
  write("apps/web/package.json", "{}\n")
  write("apps/web/vercel.json", "{}\n")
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
  rmSync(folder, { recursive: true, force: true })
})

test("removes the website and its lines, from any folder", () => {
  const { status, stdout, stderr } = reset()
  expect(stderr).toBe("")
  expect(status).toBe(0)
  expect(existsSync(join(kit, "apps/site"))).toBe(false)
  expect(existsSync(join(kit, ".github/workflows/reset.yml"))).toBe(false)
  expect(existsSync(join(kit, "apps/web/vercel.json"))).toBe(false)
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
    "Git hides new files",
    () => {
      git("config", "status.showUntrackedFiles", "no")
      write("mine.txt", "mine")
    },
    "not committed",
  ],
  [
    "package.json cannot be written",
    () => {
      chmodSync(join(kit, "package.json"), 0o444)
    },
    "could not be removed",
  ],
  [
    "the workflow is missing",
    () => {
      git("rm", "-q", ".github/workflows/reset.yml")
    },
    "reset.yml is not here",
  ],
  [
    "the settings of Vercel are missing",
    () => {
      git("rm", "-q", "apps/web/vercel.json")
    },
    "vercel.json is not here",
  ],
  [
    "package.json has no such line",
    () => {
      write("package.json", "{}\n")
    },
    "package.json needs a line",
  ],
])(
  "changes nothing when %s",
  (_, change, reason) => {
    change()
    const before = git("status", "--porcelain")
    const { status, stderr } = reset()
    expect(status).toBe(1)
    expect(stderr).toContain(reason)
    expect(stderr).toContain("Nothing was changed.")
    expect(git("status", "--porcelain")).toBe(before)
  },
  30_000
)

test("changes nothing in a folder that another repository ignores", () => {
  rmSync(join(kit, ".git"), { recursive: true, force: true })
  execFileSync("git", ["init", "-q", folder])
  writeFileSync(join(folder, ".gitignore"), "kit\n")
  expect(reset().stderr).toContain("belongs to the Git repository")
  expect(existsSync(join(kit, "apps/site/reset.ts"))).toBe(true)
}, 30_000)

test.skipIf(process.platform === "win32")(
  "goes on when only the old folder cannot be deleted, and names it",
  () => {
    const locked = join(kit, "apps/site/locked")
    mkdirSync(locked)
    writeFileSync(join(locked, "file"), "")
    chmodSync(locked, 0o555)
    const { status, stderr } = reset("--force")
    const [, old = ""] = /Delete the folder (\S+) by hand/.exec(stderr) ?? []
    chmodSync(join(kit, old, "locked"), 0o755)
    expect(status).toBe(1)
    expect(existsSync(join(kit, "apps/site"))).toBe(false)
    expect(existsSync(join(kit, ".github/workflows/reset.yml"))).toBe(false)
  },
  60_000
)

test("--force takes uncommitted work along, and a misspelled option stops", () => {
  write("mine.txt", "mine")
  expect(reset("--forse").stderr).toContain("no option --forse")
  expect(reset("--", "--force").status).toBe(0)
  expect(readFileSync(join(kit, "mine.txt"), "utf8")).toBe("mine")
}, 60_000)
