import { execFileSync } from "node:child_process"
import { existsSync, globSync, readFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"

import { expect, test } from "vite-plus/test"

const skillFiles = globSync(
  ".agents/skills/{tanstart-base,ui-flow,verify-web}/SKILL.md"
)
const files = [
  "AGENTS.md",
  "CLAUDE.md",
  "README.md",
  "REVIEW.md",
  ...globSync("docs/*.md"),
  ...globSync("docs/product/*.md"),
  "docs/sdlc/README.md",
  "docs/sdlc/debt.md",
  ...globSync(".claude/rules/*.md"),
  ...skillFiles,
]

const read = (file: string) => readFileSync(file, "utf8")
const withoutCode = (text: string) => text.replaceAll(/^```[\s\S]*?^```/gm, "")

const workspaceExports = new Map<
  string,
  { dir: string; exports: Record<string, string> }
>()
for (const file of globSync("packages/*/package.json")) {
  const parsed: unknown = JSON.parse(read(file))
  if (typeof parsed !== "object" || !parsed) continue
  const name: unknown = Reflect.get(parsed, "name")
  const rawExports: unknown = Reflect.get(parsed, "exports")
  if (typeof name !== "string") continue
  const exports: Record<string, string> = {}
  if (typeof rawExports === "object" && rawExports) {
    for (const [key, value] of Object.entries(rawExports)) {
      if (typeof value === "string") exports[key] = value
    }
  }
  workspaceExports.set(name, { dir: dirname(file), exports })
}

function workspaceImportExists(specifier: string) {
  const parts = specifier.split("/")
  const pkg = workspaceExports.get(parts.slice(0, 2).join("/"))
  if (!pkg) return false
  if (parts.length === 2) return true
  const subpath = `./${parts.slice(2).join("/")}`
  for (const [pattern, target] of Object.entries(pkg.exports)) {
    if (pattern === subpath) return existsSync(join(pkg.dir, target))
    if (pattern.includes("*")) {
      const [prefix = "", suffix = ""] = pattern.split("*")
      if (subpath.startsWith(prefix) && subpath.endsWith(suffix)) {
        const star = subpath.slice(
          prefix.length,
          subpath.length - suffix.length
        )
        return existsSync(join(pkg.dir, target.replace("*", star)))
      }
    }
  }
  return false
}

function existsWithExtension(base: string) {
  return ["", ".ts", ".tsx", ".js", ".mjs"].some((ext) =>
    existsSync(base + ext)
  )
}

const ignoredCodePaths = [
  /(^|\/)\.env\.local$/,
  /(^|\/)\.output\//,
  /^src\/paraglide(\/|$)/,
  /^components\/form\/$/,
  /^features\/items(\/|$)/,
]

function codePathExists(token: string) {
  if (/[\s<>*…?:]/.test(token)) return true
  if (ignoredCodePaths.some((pattern) => pattern.test(token))) return true
  if (token.startsWith("@workspace/")) return workspaceImportExists(token)
  if (token.startsWith("@/")) {
    const rest = token.slice(2)
    if (!rest) return true
    return (
      existsWithExtension(join("apps/web/src", rest)) ||
      existsWithExtension(join("apps/dashboard/src", rest))
    )
  }
  if (/^(apps|packages|tooling|docs|patches|\.claude|\.agents)\//.test(token)) {
    return existsSync(token)
  }
  if (/^(src|e2e|messages|scripts|project\.inlang)\//.test(token)) {
    return (
      existsSync(join("apps/web", token)) ||
      existsSync(join("apps/dashboard", token))
    )
  }
  if (/^(features|routes|components|lib)\//.test(token)) {
    const clean = token.replace(/\/$/, "")
    if (!clean) return true
    return (
      existsSync(join("apps/web/src", clean)) ||
      existsSync(join("apps/dashboard/src", clean))
    )
  }
  return true
}

function brokenCodePaths(file: string, text = read(file)) {
  const tokens = [...withoutCode(text).matchAll(/`([^`\n]+)`/g)].map(
    ([, token = ""]) => token
  )
  return [...new Set(tokens.filter((token) => !codePathExists(token)))]
}

function anchors(text: string) {
  return [...withoutCode(text).matchAll(/^#+ (.+)$/gm)].map(([, title = ""]) =>
    title
      .toLowerCase()
      .replaceAll(/[^\p{L}\p{N}\s_-]/gu, "")
      .replaceAll(" ", "-")
  )
}

function brokenLinks(file: string, text = read(file)) {
  return [...withoutCode(text).matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, link = ""]) => link)
    .filter((link) => !/^[a-z]+:/.test(link))
    .filter((link) => {
      const [path = "", anchor] = link.split("#")
      const target = path ? join(dirname(file), path) : file
      if (!existsSync(target)) return true
      if (!anchor) return false
      return !anchors(path ? read(target) : text).includes(anchor)
    })
}

test("finds a missing file and a missing heading", () => {
  const text = "# Here\n[a](nope.md) [b](#gone) [c](#here) [d](https://x.test)"
  expect(brokenLinks("README.md", text)).toEqual(["nope.md", "#gone"])
})

test.each(files)("%s has no broken links", (file) => {
  expect(brokenLinks(file)).toEqual([])
})

const recordLinks = (text: string) =>
  [
    ...withoutCode(text).matchAll(
      /\]\((?![a-z]+:)([^)\s]*\d{4}-\d\d-\d\d-[^)\s]*)\)/g
    ),
  ].map(([, link]) => link)

test("finds a link to a record", () => {
  const text =
    "[a](sdlc/2026-12-28-x/spec.md#y) [b](2026-12-28-x/) [c](https://x.test/2026-12-28-x/) [d](sdlc/debt.md)"
  expect(recordLinks(text)).toEqual([
    "sdlc/2026-12-28-x/spec.md#y",
    "2026-12-28-x/",
  ])
})

const isTheKit = /"name": "tanstart-kit"/.test(read("package.json"))

test.runIf(isTheKit).each(files)(
  "%s links to the records of the kit by URL: a new project leaves them behind",
  (file) => {
    expect(recordLinks(read(file))).toEqual([])
  }
)

test("finds missing code paths and imports in backticks", () => {
  const text =
    "`@/lib/nope` `src/lib/gone.ts` `@workspace/core/nope` `packages/core/src/request/log.server.ts` `@workspace/auth/session`"
  expect(brokenCodePaths("README.md", text)).toEqual([
    "@/lib/nope",
    "src/lib/gone.ts",
    "@workspace/core/nope",
  ])
})

test.each(files)("%s has no broken code paths", (file) => {
  expect(brokenCodePaths(file)).toEqual([])
})

const notOurs = new Set([
  "DataTable",
  "ScriptOnce",
  "errorComponent",
  "getCoreRowModel",
  "localStorage",
  "onCatch",
  "onSubmitInvalid",
  "pendingComponent",
  "taskId",
  "useReactTable",
  "useServerFn",
])
const source = globSync(
  [
    "{apps,packages,tooling}/*/{src,e2e,scripts,project.inlang}/**",
    "{apps,packages}/*/{*.ts,package.json}",
  ],
  { exclude: ["**/paraglide/**"], withFileTypes: true }
)
  .filter((entry) => entry.isFile())
  .map((entry) => read(join(entry.parentPath, entry.name)))
const names = new Set(
  [...source, ...globSync("{*.ts,*.json,.claude/*.json}").map(read)].flatMap(
    (text) => text.match(/[A-Za-z_]\w*/g) ?? []
  )
)

function unknownNames(file: string, text = read(file)) {
  const found = [...withoutCode(text).matchAll(/`([^`\n]+)`/g)]
    .flatMap(([, token = ""]) => token.match(/\b[A-Za-z]\w*\b/g) ?? [])
    .filter((name) => /[a-z][A-Z]/.test(name))
  return [...new Set(found)].filter(
    (name) => !names.has(name) && !notOurs.has(name)
  )
}

test("finds a name in backticks that the code does not have", () => {
  const text = "`requireSession` `readProfileOfNobody` `useReactTable`"
  expect(unknownNames("README.md", text)).toEqual(["readProfileOfNobody"])
})

test("knows a name that only the config file of an app holds", () => {
  expect(unknownNames("README.md", "`failOnFlakyTests`")).toEqual([])
})

test.each(files)("%s names only code that exists", (file) => {
  expect(unknownNames(file)).toEqual([])
})

test("our skills follow the Agent Skills format", () => {
  expect(skillFiles).toHaveLength(3)
  for (const file of skillFiles) {
    const text = read(file)
    const field = (name: string) =>
      new RegExp(`^${name}: (.+)$`, "m").exec(text)?.[1] ?? ""
    expect(field("name")).toBe(basename(dirname(file)))
    expect(field("description").length).toBeGreaterThan(0)
    expect(field("description").length).toBeLessThanOrEqual(1024)
    expect(text.split("\n").length).toBeLessThan(500)
  }
})

test("Claude Code has a link to every skill", () => {
  const skills = globSync("*/SKILL.md", { cwd: ".agents/skills" }).toSorted()
  const linked = globSync("*", { cwd: ".claude/skills" })
    .map((name) => join(name, "SKILL.md"))
    .filter((file) => existsSync(join(".claude/skills", file)))
    .toSorted()
  expect(linked).toEqual(skills)
})

test("every TanStack skill we name is installed", () => {
  const named = files.flatMap(
    (file) => read(file).match(/@tanstack\/[\w-]+#[\w/-]+/g) ?? []
  )
  const installed = execFileSync(
    "node",
    ["node_modules/@tanstack/intent/dist/cli.mjs", "list", "--json"],
    { encoding: "utf8" }
  )
  expect(named.filter((id) => !installed.includes(`"${id}"`))).toEqual([])
}, 30_000)

const plain = (text: string) =>
  text
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replaceAll(/[`*~]/g, "")
    .replaceAll(/\s+/g, " ")
    .trim()

function sentences(text: string) {
  const body = withoutCode(text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ""))
  const blocks: string[] = []
  let current = ""
  const flush = () => {
    if (current) blocks.push(current)
    current = ""
  }
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.replace(/^\s*>\s?/, "")
    if (
      /^\s*$/.test(line) ||
      /^\s*#{1,6}\s/.test(line) ||
      /^\s*\|/.test(line) ||
      /^\s*[-*_]{3,}\s*$/.test(line)
    ) {
      flush()
      continue
    }
    if (/^\s*(?:[-*+]|\d+\.)\s+/.test(line)) {
      flush()
      current = line.replace(/^\s*(?:[-*+]|\d+\.)\s+(?:\[[ x]\]\s+)?/i, "")
      continue
    }
    current = current ? `${current} ${line.trim()}` : line.trim()
  }
  flush()
  return blocks.flatMap((block) => {
    const trimmed = block.trim()
    if (/^`[^`]+`\.?$/.test(trimmed)) return []
    return plain(trimmed.replaceAll(/(\[[^\]]+\])\([^)]+\)/g, "$1"))
      .split(/(?<=[.!?]["”’)]?)\s+/)
      .filter(Boolean)
  })
}

const normalizeSentence = (sentence: string) =>
  sentence.replaceAll(/[[\]]|^[("'“‘\s]+|[)"'”’.!?\s]+$/g, "").toLowerCase()

const wordCount = (text: string) =>
  text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length

function repeatedSentences(entries: [string, string][]) {
  const seen = new Map<string, string>()
  const repeats: string[] = []
  for (const [rawFile, text] of entries) {
    const file = rawFile.replaceAll("\\", "/")
    for (const sentence of sentences(text)) {
      const key = normalizeSentence(sentence)
      if (wordCount(sentence.replaceAll(/\[[^\]]+\]/g, "")) < 5) continue
      const first = seen.get(key)
      if (first === undefined) {
        seen.set(key, file)
      } else {
        repeats.push(`${first} & ${file}: ${sentence}`)
      }
    }
  }
  return repeats
}

test("finds a repeated sentence and ignores tables, headings and code", () => {
  const repeated = "Measure radii, contrast and widths."
  const doc = [
    "# A heading that repeats in two places",
    "# A heading that repeats in two places",
    "| A table row with five or more words |",
    "| --- |",
    "| A table row with five or more words |",
    "```md",
    "Code blocks can repeat the same five words.",
    "Code blocks can repeat the same five words.",
    "```",
    "1. `pnpm check && pnpm knip && pnpm test`",
    "2. `pnpm check && pnpm knip && pnpm test`",
    "",
    `${repeated} Keep it short.`,
    `${repeated} Keep it short.`,
  ].join("\n")
  expect(repeatedSentences([["ui-flow.md", doc]])).toEqual([
    `ui-flow.md & ui-flow.md: ${repeated}`,
  ])
})

test("finds a repeated line of a checklist and ignores the text of a link", () => {
  const line = "Every shortcut the page shows works."
  const link = "[How to add a new feature](a.md)."
  expect(
    repeatedSentences([
      ["ui.md", `- [ ] ${line}\n\n${link} See ${link}`],
      ["testing.md", `${line}\n\n${link} See ${link}`],
    ])
  ).toEqual([`ui.md & testing.md: ${line}`])
})

test("no sentence of five words or more repeats across guides and skills", () => {
  expect(repeatedSentences(files.map((file) => [file, read(file)]))).toEqual([])
})
