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
Look chosen: existing pattern, Projects

## Screens

| Page | Who opens it and why | States | Sizes and themes | Measured |
| --- | --- | --- | --- | --- |
| \`${file}\` | a member, to find a task | empty, failed | 320 to 1440, both | contrast 4.6 |
`

const chosen = (line: string) =>
  judge({
    [page]: "",
    [review]: screens(page).replace(/^Look chosen.*$/m, line),
  })
const spec = "docs/sdlc/2026-12-26-page/spec.md"
const proof = (row: string, on = "On `a8bba82`.") =>
  `## Proof\n\n${on}\n\n| Requirement | Result | Evidence |\n| --- | --- | --- |\n${row}\n`
const withRow = (row: string) => judge({ [review]: proof(row) })
const madeOn = (on: string, row = "| 1 | PASS | `pnpm test` |") =>
  judge({ [review]: proof(row, on) })
const withSpec = (text: string) =>
  judge({ [review]: "" }, { others: { [spec]: text } })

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

  test("needs every cell of its row", () => {
    const text = screens(page).replace("contrast 4.6", "")
    expect(judge({ [page]: "", [review]: text })).toContain(owes)
  })

  test.each([
    "Look chosen: B, 4 of 6 votes, the empty state of A",
    "Look chosen: existing pattern, Projects",
  ])("may say: %s", (line) => {
    expect(chosen(line)).toBeUndefined()
  })

  test.each([
    "Look chosen: B, 4 of 6 votes",
    "Look chosen: existing pattern",
    "Look chosen: existing pattern, <that page>",
    "Look chosen: <base>, <votes>, <what was taken from the others>",
    "Look chosen:",
  ])("may not say: %s", (line) => {
    expect(chosen(line)).toContain("Look chosen:")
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

describe("a new record", () => {
  test("does not claim a PASS that nothing shows", () => {
    expect(withRow("| 1 | PASS | |")).toContain("PASS")
    expect(withRow("| 1 | **PASS** | compared by hand |")).toContain("PASS")
    expect(withRow("| 1 | PASS, with gaps | works |")).toContain("PASS")
    expect(withRow("| `url.ts` | PASS | works |")).toContain("PASS")
    expect(withRow("| 1 | PASS | `pnpm test`: 12 passed |")).toBeUndefined()
    expect(withRow("| 1 | PASS | [dark](proof/dark.png) |")).toBeUndefined()
    expect(withRow("| 1 | PASS | url.test.ts |")).toBeUndefined()
    expect(withRow("| 1 | NOT RUN | no phone |")).toBeUndefined()
  })

  test("names what its evidence was made on", () => {
    expect(madeOn("On the final code, 2026-12-28.")).toContain("snapshot")
    expect(madeOn("On the final code, 20261228.")).toContain("snapshot")
    expect(madeOn("Snapshot: 793940e1c2d3")).toBeUndefined()
    expect(madeOn("", "| 1 | NOT RUN | nothing to run |")).toBeUndefined()
  })

  test("does not leave its spec unproven", () => {
    expect(withSpec("The rewrite on Vercel is `unproven`.")).toContain(
      "unproven"
    )
    expect(
      withSpec("`unproven, accepted`, but `unproven`\n\nA is unproven")
    ).toContain("A is unproven")
    expect(withSpec("The rewrite is `unproven, accepted`: no account.")).toBe(
      undefined
    )
  })

  test("may be a lane M record without a spec, a proof or tests", () => {
    expect(judge({ [review]: "# Review\n\nR1: 0 findings" })).toBeUndefined()
  })

  test("is judged once, and one from after the rule always", () => {
    const bad = proof("| 1 | PASS | |")
    const later = "docs/sdlc/2027-01-02-page/review.md"
    expect(judge({ [review]: bad }, { added: [] })).toBeUndefined()
    expect(judge({ [later]: bad }, { added: [] })).toContain("PASS")
    expect(
      judge({ [code]: "" }, { message: cite(later), others: { [later]: bad } })
    ).toContain("PASS")
  })

  test("a new spec says where it differs from the request", () => {
    const say = (text: string) => judge({ [spec]: text })
    expect(say("# Spec")).toContain("Different from what the owner asked:")
    expect(say("Different from what the owner asked:\n\nMore")).toBeDefined()
    expect(say("**Different from what the owner asked:** ")).toBeDefined()
    expect(
      say("**Different from what the owner asked:** nothing")
    ).toBeUndefined()
    expect(
      say("Points: 0. Different from what the owner asked: nothing.")
    ).toBeUndefined()
    expect(judge({ [spec]: "# Spec" }, { added: [] })).toBeUndefined()
  })
})

const broken = (cells: string) =>
  `## Broken once\n\n| Test | Taken out | Red |\n| --- | --- | --- |\n${cells}\n`

describe("a new test", () => {
  const file = "apps/web/src/lib/__tests__/url.test.ts"
  const one = 'test("a", () => {})\n'
  const say = (text: string, before: Texts = {}, tests = one) =>
    judge({ [code]: "", [file]: tests, [review]: text }, { before })

  test("was seen failing, and its record says so", () => {
    expect(say("")).toContain("Broken once")
    expect(say(broken(""))).toContain("Broken once")
    expect(say(broken(`| \`${file}\` | the check | |`))).toContain(
      "Broken once"
    )
    const others = "a-url.test.ts packages/core/src/__tests__/url.test.ts"
    expect(say(broken(`| ${others} | the check | 1 failed |`))).toContain(file)
    expect(
      say(broken(`| \`${file}\` | the check | 1 failed |`))
    ).toBeUndefined()
  })

  test("counts, not a renamed or moved one", () => {
    expect(say("", { [file]: 'test("b", () => {})\n' })).toBeUndefined()
    expect(say("", { [file]: one }, one + one)).toContain("Broken once")
    expect(
      say("", { [file]: one }, "  test.each([1])('c', f)\n" + one)
    ).toContain("Broken once")
    expect(say("", {}, "/a/.test(b)\ntest.describe('x', f)\n")).toBeUndefined()
    const old = "apps/web/src/__tests__/url.test.ts"
    expect(
      judge(
        { [code]: "", [file]: one, [old]: "", [review]: "" },
        { before: { [old]: one } }
      )
    ).toBeUndefined()
  })

  test("needs no record of its own", () => {
    expect(judge({ [file]: one })).toBeUndefined()
  })
})

describe("a limit", () => {
  const file = "apps/web/e2e/layout-shift.spec.ts"
  const after = "docs/sdlc/2026-12-30-box/review.md"
  const old = "docs/sdlc/2026-12-29-emil-skills/review.md"
  const row = (note: string) => broken(`| \`${file}\` | a block | ${note} |`)
  const say = (source: string, record: string, before: Texts = {}) =>
    judge({ [file]: source, [after]: record }, { before })

  const moved = (value: string, earlier?: string) =>
    problem({
      files: [file, "apps/web/e2e/shift.spec.ts"],
      added: ["apps/web/e2e/shift.spec.ts"],
      message: "test: rename\n\nSdlc-Lane: S",
      read: (path) => (path === file ? undefined : `const LIMIT = ${value}\n`),
      before: (path) => (path === file ? "const LIMIT = 0.001\n" : earlier),
    })

  test("needs healthy and broken values with the limit strictly between them", () => {
    expect(
      say(
        "const LIMIT = 0.003\n",
        row("limit 0.003, healthy 0.0005, broken 0.0021")
      )
    ).toContain("Broken once")
    expect(
      say(
        "const LIMIT = 0.001\n",
        row("limit 0.001, healthy 0.0005, broken 0.0021")
      )
    ).toBeUndefined()
    expect(
      say(
        "const minThreshold = 4.5\n",
        row("limit 4.5, healthy 7.2, broken 3.1")
      )
    ).toBeUndefined()
    expect(
      say(
        "const LIMIT = 0.001\n",
        row("limit 0.001, healthy 0.001, broken 0.002")
      )
    ).toContain("limit 0.001, healthy")
    expect(
      say(
        "const LIMIT = 0.001\n",
        row("limit 0.001, healthy 0.0005, broken 0.001")
      )
    ).toContain("limit 0.001, healthy")
    expect(
      say(
        "const LIMIT = 0.001\n",
        row("limit 0.002, healthy 0.0005, broken 0.003")
      )
    ).toContain("limit 0.001, healthy")
  })

  test("sees limit, tolerance and threshold in any case, with separators and types", () => {
    expect(say("const maxTolerance: number = 1_000\n", "")).toContain(
      "maxTolerance"
    )
    expect(
      say(
        "const maxTolerance: number = 1_000\n",
        row("limit 1000, healthy 200, broken 2_000")
      )
    ).toBeUndefined()
    expect(say("const cls_threshold = 0.05\r\n", "")).toContain("cls_threshold")
    expect(
      say(
        "const cls_threshold = 0.05\r\n",
        row("limit 0.05, healthy 0.01, broken 0.2").replaceAll("\n", "\r\n")
      )
    ).toBeUndefined()
    expect(say("const QUIET_MS = 500\n", "")).toBeUndefined()
  })

  test("reads a number with an exponent, on a line of its own or before a comment", () => {
    for (const source of [
      "const LIMIT = 1e+3\n",
      "const LONG_LIMIT =\n  1000\n",
      "const LIMIT = 1000 // shortcut: guessed\n",
    ]) {
      expect(say(source, "")).toContain("= 1000")
      expect(
        say(source, row("limit 1000, healthy 2, broken 2e+3."))
      ).toBeUndefined()
    }
  })

  test("may move with its file", () => {
    expect(moved("0.001")).toBeUndefined()
    expect(moved("0.003")).toContain("LIMIT = 0.003")
    expect(moved("0.001", "const LIMIT = 9\n")).toContain("LIMIT = 0.001")
  })

  test("judges a commit without a record, and ignores unchanged or removed limits", () => {
    expect(judge({ [file]: "const LIMIT = 0.001\n" })).toContain("Broken once")
    expect(
      say("const LIMIT = 0.001\n", "", { [file]: "const LIMIT = 0.003\n" })
    ).toContain("Broken once")
    expect(
      say("const LIMIT = 0.001\n", "", { [file]: "const LIMIT = 0.001\n" })
    ).toBeUndefined()
    expect(
      say("const QUIET_MS = 500\n", "", { [file]: "const LIMIT = 0.001\n" })
    ).toBeUndefined()
    expect(
      problem({
        files: [file],
        added: [],
        message: "test: remove",
        read: () => undefined,
        before: () => "const LIMIT = 0.001\n",
      })
    ).toBeUndefined()
  })

  test("excuses older records, reverts and the commit that brings the kit in", () => {
    expect(
      judge({ [file]: "const LIMIT = 0.001\n", [old]: "" })
    ).toBeUndefined()
    expect(
      judge(
        { [file]: "const LIMIT = 0.001\n" },
        { message: `revert: x\n\nThis reverts commit ${"a".repeat(40)}.` }
      )
    ).toBeUndefined()
    expect(
      judge(
        { "tooling/check-sdlc.ts": "", [file]: "const LIMIT = 0.001\n" },
        { message: "chore: start\n\nSdlc-Lane: S" }
      )
    ).toBeUndefined()
  })
})

describe("a cited doc in a spec", () => {
  const afterReview = "docs/sdlc/2026-12-30-box/review.md"
  const afterSpec = "docs/sdlc/2026-12-30-box/spec.md"
  const oldReview = "docs/sdlc/2026-12-29-emil-skills/review.md"
  const oldSpec = "docs/sdlc/2026-12-29-emil-skills/spec.md"
  const check = (specText: string, docs: Texts = {}) =>
    judge({ [afterReview]: "" }, { others: { [afterSpec]: specText, ...docs } })

  test("needs a quotation that the named file holds", () => {
    const ui = { "docs/ui.md": "The test sees no shift without a neighbour." }
    expect(check("`docs/ui.md` says so.", ui)).toContain("docs/ui.md")
    expect(check('`docs/ui.md` says "something else entirely".', ui)).toContain(
      "docs/ui.md"
    )
    expect(check('`docs/missing.md` says "anything".', ui)).toContain(
      "docs/missing.md"
    )
    expect(
      check(
        '`docs/ui.md` says "The test sees no shift without a neighbour."',
        ui
      )
    ).toBeUndefined()
    expect(
      check("`docs/ui.md` says \u201cThe test sees no shift\u201d.", ui)
    ).toBeUndefined()
  })

  test("checks all five verbs and ignores other clauses", () => {
    const ui = {
      "docs/ui.md": "| --- |\n\nEvery button keeps a visible focus.",
    }
    for (const verb of ["says", "states", "names", "explains", "tells"]) {
      expect(check(`\`docs/ui.md\` ${verb} so.`, ui)).toContain("docs/ui.md")
      expect(
        check(`\`docs/ui.md\` ${verb} "visible focus".`, ui)
      ).toBeUndefined()
    }
    for (const empty of ['" "', '"*"', '"a"', '"."', '"--- |"'])
      expect(check(`\`docs/ui.md\` says ${empty}`, ui)).toContain("docs/ui.md")
    expect(check('The old case: "`docs/ui.md` says so."', ui)).toBeUndefined()
    expect(check("`docs/ui.md`, which says so.", ui)).toBeUndefined()
    expect(check("`docs/ui.md` also says so.", ui)).toBeUndefined()
  })

  test("ignores markdown marks and whitespace differences on both sides", () => {
    const ui = {
      "docs/ui.md":
        "The **browser** reports no shift for `text`\r\nthat grows without a neighbour.",
    }
    expect(
      check(
        '`docs/ui.md` explains "The browser reports no shift for `text` that grows without a neighbour."\r\n',
        ui
      )
    ).toBeUndefined()
    expect(
      judge(
        {
          [afterReview]: "",
          "docs/ui.md": "New rule in this commit.",
        },
        {
          others: {
            [afterSpec]: '`docs/ui.md` states "New rule in this commit."',
          },
        }
      )
    ).toBeUndefined()
  })

  test("starts after 2026-12-29", () => {
    expect(
      judge(
        { [oldReview]: "" },
        { others: { [oldSpec]: "`docs/ui.md` says so." } }
      )
    ).toBeUndefined()
  })
})

const bringIn = (file: string, text: string) =>
  judge(
    { "tooling/check-sdlc.ts": "", [page]: "", [file]: text },
    { message: "chore: x\n\nSdlc-Lane: S" }
  )

describe("the commit that brings the kit in", () => {
  test("is still judged for the records and specs it adds", () => {
    expect(bringIn(review, proof("| 1 | PASS | |"))).toContain("PASS")
    expect(bringIn(spec, "# Spec")).toContain("Different from what the owner")
    expect(bringIn(review, "how the kit came in")).toBeUndefined()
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

  test("both modes compare the tests with the commit before", () => {
    const file = "apps/web/src/lib/__tests__/url.test.ts"
    const later = "docs/sdlc/2027-01-02-page/review.md"
    write(file, 'test("a", f)\n')
    commit("test: x")
    write(file, 'test("b", f)\n')
    write(later, "new")
    git("add", "-A")
    expect(acceptsMessage("test: y")).toBe(true)
    commit("test: y")
    expect(accepts("range", "HEAD~1")).toBe(true)

    write(file, 'test("b", f)\ntest("c", f)\n')
    git("add", "-A")
    expect(acceptsMessage(cite(later))).toBe(false)
    commit(cite(later))
    expect(accepts("range", "HEAD~1")).toBe(false)
  })

  test("the commit that brings the kit in owes nothing for its pages and tests, the next one does", () => {
    const unit = "apps/web/src/lib/__tests__/url.test.ts"
    const later = "docs/sdlc/2027-01-02-page/review.md"
    const start = "chore: start from the kit"
    write("tooling/check-sdlc.ts", "1")
    write(page, "1")
    write(unit, 'test("a", f)\n')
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
