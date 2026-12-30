import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"

import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test"

import { problem } from "../check-sdlc"

const checker = resolve("tooling/check-sdlc.ts")
const code = "apps/web/src/lib/url.ts"
const page = "apps/web/src/routes/index.tsx"
const review = "docs/sdlc/2026-12-26-page/review.md"
const cite = (path: string) => `feat: x\n\nSdlc-Review: ${path}`

type Texts = Record<string, string>

function judge(
  changed: Texts,
  {
    message = "feat: x",
    added = Object.keys(changed),
    others = {},
    before = {},
  }: { message?: string; added?: string[]; others?: Texts; before?: Texts } = {}
) {
  const tree: Texts = { ...others, ...changed }
  return problem({
    files: Object.keys(changed),
    added,
    message,
    read: (file) => tree[file],
    before: (file) => before[file],
  })
}

const citing = (path: string, others: Texts) =>
  judge({ [code]: "" }, { message: cite(path), others })
const addPage = (message: string) => judge({ [page]: "" }, { message })

const styled = (end: string) =>
  judge({ [code]: "" }, { message: `style: x${end}` })

describe("the rule", () => {
  test.each([
    code,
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
    expect(judge({ [file]: "" })).toContain(file)
  })

  test.each([
    ["docs", ["docs/auth.md"]],
    ["unit tests", ["apps/web/src/lib/__tests__/url.test.ts"]],
    ["dependencies", ["package.json", "pnpm-lock.yaml"]],
    ["code with its review", [code, review]],
  ])("%s may be committed", (_, files) => {
    const texts = Object.fromEntries(files.map((file) => [file, ""]))
    expect(judge(texts, { message: "chore: x" })).toBeUndefined()
  })

  test("lane S needs the exact trailer on its own line", () => {
    expect(styled("\n\nSdlc-Lane: S\n")).toBeUndefined()
    expect(styled(", not Sdlc-Lane: S")).toBeDefined()
    expect(styled("\n\nSdlc-Lane: M")).toBeDefined()
  })

  test("a cited review must be committed and be a review", () => {
    expect(citing(review, { [review]: "" })).toBeUndefined()
    expect(citing(review, {})).toBeDefined()
    expect(citing("README.md", { "README.md": "" })).toBeDefined()
  })
})

const screens = (file: string) => `
## Screens

| Page | Who opens it and why | Beside what | Differences kept |
| --- | --- | --- | --- |
| \`${file}\` | a member, to find a task | the projects page | none |
`

describe("a new page", () => {
  const owes = "needs a row in `## Screens`"

  test("needs a record that names it", () => {
    expect(judge({ [page]: "", [review]: "" })).toContain(owes)
    expect(judge({ [page]: "", [review]: screens(code) })).toContain(owes)
    expect(judge({ [page]: "", [review]: screens(page) })).toBeUndefined()
  })

  test("may cite the record", () => {
    const say = (text: string) =>
      judge(
        { [page]: "" },
        { message: cite(review), others: { [review]: text } }
      )
    expect(say("")).toContain(owes)
    expect(say(screens(page))).toBeUndefined()
  })

  test("is not excused by lane S, but by a revert", () => {
    expect(addPage("style: x\n\nSdlc-Lane: S")).toContain(owes)
    expect(addPage(`revert: x\n\nThis reverts commit ${"a".repeat(40)}.`)).toBe(
      undefined
    )
  })

  test("needs more than the name of the file in its row", () => {
    const text = `## Screens\n\n| Page | Why |\n| --- | --- |\n| \`${page}\` | |\n`
    expect(judge({ [page]: "", [review]: text })).toContain(owes)
  })

  test.each([
    "apps/web/src/routes/__root.tsx",
    "apps/dashboard/src/routes/_authed.tsx",
    "apps/dashboard/src/routes/_authed/$.tsx",
    "apps/web/src/routes/api/health.ts",
    "apps/web/src/routes/__tests__/index.test.tsx",
    "apps/web/src/components/entry-page.tsx",
  ])("%s is none", (file) => {
    expect(judge({ [file]: "", [review]: "" })).toBeUndefined()
  })

  test("in a folder or of a third app is one", () => {
    for (const file of [
      "apps/dashboard/src/routes/_authed/tasks.$taskId.tsx",
      "apps/a-third-app/src/routes/index.tsx",
    ])
      expect(judge({ [file]: "", [review]: "" })).toContain(owes)
  })

  test("is not a page that only changed", () => {
    expect(judge({ [page]: "", [review]: "" }, { added: [] })).toBeUndefined()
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
    write(code, "1")
    git("add", "-A")
    expect(acceptsMessage("feat: x")).toBe(false)
    commit("feat: x")
    expect(accepts("range", "HEAD~1")).toBe(false)

    write(code, "2")
    write(review, "new")
    git("add", "-A")
    expect(acceptsMessage("feat: y")).toBe(true)
    commit("feat: y")
    expect(accepts("range", "HEAD~1")).toBe(true)
  })

  test("deleting a review does not count as a review", () => {
    write(code, "1")
    rmSync(join(repo, review))
    git("add", "-A")

    expect(acceptsMessage("feat: x")).toBe(false)
    commit("feat: x")
    expect(accepts("range", "HEAD~1")).toBe(false)
  })

  test("a cited review has to be in git, not only on disk", () => {
    const other = "docs/sdlc/2026-12-27-other/review.md"
    write(code, "1")
    git("add", "-A")
    write(other, "new")

    expect(acceptsMessage(cite(other))).toBe(false)
    expect(acceptsMessage(cite(review))).toBe(true)
    expect(acceptsMessage(cite("docs/sdlc/*/review.md"))).toBe(false)
  })

  test("a new page is refused without its row, and a moved one is not", () => {
    const text = "export const Route = 1\n".repeat(9)
    write(page, text)
    write(review, "new")
    git("add", "-A")
    expect(acceptsMessage("feat: x")).toBe(false)
    commit("feat: x")
    expect(accepts("range", "HEAD~1")).toBe(false)

    git("mv", page, "apps/web/src/routes/start.tsx")
    expect(acceptsMessage(cite(review))).toBe(true)
    commit(cite(review))
    expect(accepts("range", "HEAD~1")).toBe(true)
  })

  test("the commit that brings the kit in owes nothing for its pages, the next one does", () => {
    const later = "docs/sdlc/2027-01-02-page/review.md"
    const start = "chore: start from the kit"
    write("tooling/check-sdlc.ts", "1")
    write(page, "1")
    write(later, "how the kit came in")
    git("add", "-A")
    expect(acceptsMessage(start)).toBe(true)
    git("rm", "-q", "--cached", later)
    expect(acceptsMessage(start)).toBe(false)
    expect(acceptsMessage(`${start}\n\nSdlc-Lane: S`)).toBe(true)
    git("add", "-A")
    git("commit", "-m", start)
    expect(accepts("range", "HEAD~1")).toBe(true)

    write("apps/web/src/routes/about.tsx", "1")
    write("tooling/check-sdlc.ts", "2")
    git("add", "-A")
    expect(acceptsMessage(cite(later))).toBe(false)
    commit(cite(later))
    expect(accepts("range", "HEAD~1")).toBe(false)
  })

  test("a merge is accepted", () => {
    git("checkout", "-b", "feature")
    write("docs/a.md", "a")
    commit("docs: a")
    git("checkout", "main")
    write(code, "1")
    commit("style: x\n\nSdlc-Lane: S")
    git("checkout", "feature")
    git("merge", "--no-commit", "--no-ff", "main")

    expect(acceptsMessage("Merge branch 'main' into feature")).toBe(true)
  })

  test("a revert is accepted", () => {
    write(code, "1")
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
    expect(update(code)).toBe(false)
  })
})
