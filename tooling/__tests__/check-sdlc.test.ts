import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test"

import { problem } from "../check-sdlc"

const checker = resolve("tooling/check-sdlc.ts")
const page = "apps/web/src/routes/index.tsx"
const review = "docs/sdlc/2026-12-26-page/review.md"
const committed = () => true
const cite = (path: string) => `feat: x\n\nSdlc-Review: ${path}`
const judge = (message: string) => problem([page], message, committed)

describe("the rule", () => {
  test.each([
    page,
    "apps/web/vite.config.ts",
    "apps/web/scripts/fake-backend.ts",
    "vite.config.ts",
    "tooling/lint-comments.ts",
    "patches/router.patch",
    ".github/workflows/ci.yml",
    ".vite-hooks/commit-msg",
    ".claude/hooks/require-sdlc.mjs",
    ".claude/settings.json",
    ".claude/sdlc.json",
    ".agents/hooks.json",
  ])("%s needs a review", (file) => {
    expect(problem([file], "feat: x", committed)).toContain(file)
  })

  test.each([
    ["docs", ["docs/auth.md"]],
    ["unit tests", ["apps/web/src/lib/__tests__/url.test.ts"]],
    ["dependencies", ["package.json", "pnpm-lock.yaml"]],
    ["code with its review", [page, review]],
  ])("%s may be committed", (_, files) => {
    expect(problem(files, "chore: x", committed)).toBeUndefined()
  })

  test("lane S needs the exact trailer on its own line", () => {
    expect(judge("style: x\n\nSdlc-Lane: S\n")).toBeUndefined()
    expect(judge("style: x, not Sdlc-Lane: S")).toBeDefined()
    expect(judge("feat: x\n\nSdlc-Lane: M")).toBeDefined()
  })

  test("a cited review must be committed and be a review", () => {
    expect(problem([page], cite(review), committed)).toBeUndefined()
    expect(problem([page], cite(review), () => false)).toBeDefined()
    expect(problem([page], cite("README.md"), committed)).toBeDefined()
  })
})

describe("in a repository", { timeout: 60_000 }, () => {
  let repo: string

  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: repo, encoding: "utf8", stdio: "pipe" })
  const write = (file: string, text: string) => {
    mkdirSync(join(repo, dirname(file)), { recursive: true })
    writeFileSync(join(repo, file), text)
  }
  const commit = (message: string) => {
    git("add", "-A")
    git("commit", "-m", message)
  }
  const accepts = (...args: string[]) =>
    spawnSync("node", [checker, ...args], { cwd: repo }).status === 0
  const acceptsMessage = (message: string) => {
    const file = join(repo, ".git/MESSAGE")
    writeFileSync(file, message)
    return accepts("message", file)
  }
  const update = (file: string) => {
    write(file, String(Math.random()))
    git("add", "-A")
    git(
      "-c",
      "user.name=dependabot[bot]",
      "-c",
      "user.email=49699333+dependabot[bot]@users.noreply.github.com",
      "commit",
      "-m",
      "chore(deps): bump"
    )
    return accepts("range", "HEAD~1")
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "check-sdlc-"))
    git("init", "-b", "main")
    git("config", "user.name", "t")
    git("config", "user.email", "t@example.com")
    git("config", "commit.gpgsign", "false")
    write(review, "old")
    commit("docs: start")
  }, 60_000)

  afterEach(() => {
    rmSync(repo, { recursive: true, force: true })
  })

  test("both modes refuse code without a review and accept it with one", () => {
    write(page, "1")
    git("add", "-A")
    expect(acceptsMessage("feat: x")).toBe(false)
    commit("feat: x")
    expect(accepts("range", "HEAD~1")).toBe(false)

    write(page, "2")
    write(review, "new")
    git("add", "-A")
    expect(acceptsMessage("feat: y")).toBe(true)
    commit("feat: y")
    expect(accepts("range", "HEAD~1")).toBe(true)
  })

  test("deleting a review does not count as a review", () => {
    write(page, "1")
    rmSync(join(repo, review))
    git("add", "-A")

    expect(acceptsMessage("feat: x")).toBe(false)
    commit("feat: x")
    expect(accepts("range", "HEAD~1")).toBe(false)
  })

  test("a cited review has to be in git, not only on disk", () => {
    const other = "docs/sdlc/2026-12-27-other/review.md"
    write(page, "1")
    git("add", "-A")
    write(other, "new")

    expect(acceptsMessage(cite(other))).toBe(false)
    expect(acceptsMessage(cite(review))).toBe(true)
    expect(acceptsMessage(cite("docs/sdlc/*/review.md"))).toBe(false)
  })

  test("a merge is accepted", () => {
    git("checkout", "-b", "feature")
    write("docs/a.md", "a")
    commit("docs: a")
    git("checkout", "main")
    write(page, "1")
    commit("style: x\n\nSdlc-Lane: S")
    git("checkout", "feature")
    git("merge", "--no-commit", "--no-ff", "main")

    expect(acceptsMessage("Merge branch 'main' into feature")).toBe(true)
  })

  test("a revert is accepted", () => {
    write(page, "1")
    commit("style: x\n\nSdlc-Lane: S")
    git("revert", "--no-edit", "HEAD")

    expect(accepts("range", "HEAD~1")).toBe(true)
  })

  test("a file name outside ASCII is seen", () => {
    write("apps/web/src/ảnh.ts", "1")
    git("add", "-A")

    expect(acceptsMessage("feat: x")).toBe(false)
  })

  test("a base that a force push removed is refused with a reason", () => {
    const { status, stderr } = spawnSync(
      "node",
      [checker, "range", "1".repeat(40)],
      { cwd: repo, encoding: "utf8" }
    )

    expect(status).toBe(1)
    expect(stderr).toMatch(/^Commit 1{40} is not in this clone/)
  })

  test("Dependabot may update an action, and nothing else", () => {
    expect(update(".github/workflows/ci.yml")).toBe(true)
    expect(update(page)).toBe(false)
  })
})
