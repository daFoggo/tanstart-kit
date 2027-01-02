import { execFileSync } from "node:child_process"
import { existsSync, globSync } from "node:fs"
import { basename, dirname, join, matchesGlob } from "node:path"

import { expect, test } from "vite-plus/test"

import { addedPackages, blocksOf, paste, read } from "../guide-code"
import { slugOf } from "../heading-slug"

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

const withoutCode = (text: string) => text.replaceAll(/^```[\s\S]*?^```/gm, "")
const inBackticks = (text: string) =>
  [...withoutCode(text).matchAll(/`([^`\n]+)`/g)].map(([, token = ""]) => token)

const website = globSync("apps/*/reset.ts").map((file) =>
  dirname(file).replaceAll("\\", "/")
)
const leaves = (path: string) =>
  [
    ...website.map((app) => `${app}{,/**}`),
    // shortcut: the examples still stand in the dashboard, delete the lines below once they have moved to the site
    "apps/dashboard/src/features/{account,preferences,projects,users}{,/**}",
    "apps/dashboard/src/routes/_authed/{account,preferences,projects,users}.tsx",
    "apps/dashboard/src/components/{role-badges,table-pages}.tsx",
    "apps/dashboard/src/lib/{,__tests__/}{pages,format-date}{,.test}.ts",
    "apps/web/e2e/{preferences,projects,new-project,users,dialog,examples}.spec.ts",
  ].some((pattern) => matchesGlob(path.replaceAll("\\", "/"), pattern))

const guides = globSync("docs/*.md").toSorted().map(read)
const blocks = guides.flatMap(blocksOf)
const printed = blocks.filter(({ verb }) => !verb).map(({ path }) => path)
const added = new Set(
  guides.flatMap(addedPackages).flatMap(({ packages }) => packages)
)

const exists = (path: string) => {
  const clean = path.replaceAll("\\", "/").replace(/\/$/, "")
  return (
    (existsSync(clean) && !leaves(clean)) ||
    printed.some((file) => file === clean || file.startsWith(`${clean}/`))
  )
}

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
  return ["", ".ts", ".tsx", ".js", ".mjs"].some((ext) => exists(base + ext))
}

const sourceFiles = globSync(
  [
    "{apps,packages}/*/{src,e2e,scripts,project.inlang}/**",
    "tooling/**/*.ts",
    "{apps,packages}/*/{*.ts,package.json}",
  ],
  {
    exclude: ["**/{paraglide,node_modules}/**", "tooling/__tests__/**"],
    withFileTypes: true,
  }
)
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name).replaceAll("\\", "/"))
  .filter((file) => !leaves(file))
const source = sourceFiles.map(read)
const fileNames = new Set(
  [...sourceFiles, ...globSync("*.ts"), ...printed].map((file) =>
    basename(file)
  )
)

const ignoredCodePaths = [
  /(^|\/)\.env\.local$/,
  /(^|\/)\.output\//,
  /^src\/paraglide(\/|$)/,
  /^components\/form\/$/,
  /^tasks\.tsx$/,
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
    return exists(token)
  }
  if (/^(src|e2e|messages|scripts|project\.inlang)\//.test(token)) {
    return (
      exists(join("apps/web", token)) || exists(join("apps/dashboard", token))
    )
  }
  if (/^(features|routes|components|lib)\//.test(token)) {
    const clean = token.replace(/\/$/, "")
    return (
      exists(join("apps/web/src", clean)) ||
      exists(join("apps/dashboard/src", clean))
    )
  }
  if (/^[\w$][\w.$-]*\.tsx?$/.test(token)) return fileNames.has(token)
  return true
}

function brokenCodePaths(file: string, text = read(file)) {
  return [
    ...new Set(inBackticks(text).filter((token) => !codePathExists(token))),
  ]
}

function anchors(text: string) {
  return [...withoutCode(text).matchAll(/^#+ (.+)$/gm)].map(([, title = ""]) =>
    slugOf(title)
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
const names = new Set(
  [
    ...source,
    ...globSync("{*.ts,*.json,.claude/*.json}").map(read),
    ...blocks.map(({ code }) => code),
  ].flatMap((text) => text.match(/[A-Za-z_]\w*/g) ?? [])
)

function unknownNames(file: string, text = read(file)) {
  const found = inBackticks(text)
    .flatMap((token) => token.match(/\b[A-Za-z]\w*\b/g) ?? [])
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

const routeName = (file: string) =>
  file
    .replace(/^.*?\/(?:routes|pages)\//, "")
    .replace(/\.tsx?$/, "")
    .split(/[./]/)
    .find((part) => !part.startsWith("_"))
const dashboardRoutes = new Set(
  [...sourceFiles, ...printed]
    .filter((file) => /^apps\/dashboard\/(src\/routes|e2e\/pages)\//.test(file))
    .map(routeName)
)

const locales = globSync("apps/*/project.inlang/settings.json")
  .map((file) => /"locales": *\[([^\]]*)\]/.exec(read(file))?.[1] ?? "")
  .flatMap((list) => list.match(/[\w-]+/g) ?? [])
const address = new RegExp(
  `(?<![\\w.])/dashboard/(?:(?:${locales.join("|")})/)?([a-z][\\w-]*)(?![\\w*])`,
  "g"
)
const unknownRoutes = (text: string) =>
  [...text.matchAll(address)]
    .filter(([, name]) => ![...locales, "nope", "assets"].includes(name ?? ""))
    .filter(([, name]) => !dashboardRoutes.has(name))
    .map(([path]) => path)

test("finds an address of the dashboard that no page has", () => {
  expect(
    unknownRoutes("`/dashboard/gone` `/dashboard/vi/gone` `/dashboard/login`")
  ).toEqual(["/dashboard/gone", "/dashboard/vi/gone"])
})

test.each(files)("%s names only pages that exist", (file) => {
  expect(unknownRoutes(read(file))).toEqual([])
})

const importsFrom = (text: string) =>
  [...text.matchAll(/^\+?(?:import .*|\}) from "([^"]+)"$/gm)].map(
    ([, name = ""]) => name
  )
const isOurs = (name: string) => /^(@\/|@workspace\/|\.)/.test(name)

const dependenciesOf = (file: string) =>
  [
    ...read(file).matchAll(
      /^ {2}"\w*[dD]ependencies": \{\n([\s\S]*?)^ {2}\}/gm
    ),
  ].flatMap(([, list = ""]) => list.match(/(?<=^ {4}")[^"]+/gm) ?? [])
const installed = new Set([
  ...added,
  ...["package.json", ...globSync("{apps,packages}/*/package.json")]
    .filter((file) => !leaves(file))
    .flatMap(dependenciesOf),
  ...globSync("patches/*.patch").map((file) =>
    basename(file, ".patch").replace("__", "/")
  ),
])
const ofWebsite = new Set(
  website.flatMap((app) => dependenciesOf(`${app}/package.json`))
)
const unknownPackages = (text: string) =>
  [
    ...importsFrom(text).filter(
      (name) => !isOurs(name) && !name.startsWith("node:")
    ),
    ...inBackticks(text).filter(
      (token) => ofWebsite.has(token) || /^@tanstack\/[\w-]+$/.test(token)
    ),
  ].filter((name) => {
    const parts = name.split("/")
    return !installed.has(
      parts.slice(0, name.startsWith("@") ? 2 : 1).join("/")
    )
  })

test("finds a package that the base does not have and no guide adds", () => {
  const text =
    'import { a } from "react"\nimport {\n  b,\n} from "not-here/deep"\n+import { c } from "table"\n`@tanstack/nope`'
  expect(unknownPackages(text)).toEqual([
    "not-here/deep",
    "table",
    "@tanstack/nope",
  ])
})

test.each(files)("%s uses only packages that are there or added", (file) => {
  expect(unknownPackages(read(file))).toEqual([])
})

const brokenImports = ({ path, code }: { path: string; code: string }) =>
  importsFrom(code)
    .filter(isOurs)
    .filter((name) => {
      if (name.startsWith("@workspace/")) return !workspaceImportExists(name)
      const base = name.startsWith("@/")
        ? join(path.split("/").slice(0, 2).join("/"), "src", name.slice(2))
        : join(dirname(path), name)
      return !base.includes("paraglide") && !existsWithExtension(base)
    })

test("the code of the guides imports only files that exist or that they print", () => {
  const path = "apps/dashboard/src/features/x/server.ts"
  const code =
    'import { a } from "@/lib/gone"\n+import { b } from "./schemas"\n'
  expect(brokenImports({ path, code })).toEqual(["@/lib/gone", "./schemas"])
  expect(blocks.flatMap(brokenImports)).toEqual([])
})

test("pastes a block into a file", () => {
  const change = "@@\n b\n+c\n"
  expect(
    paste({ verb: "Change", code: `+z\n a\n\n${change}` }, "a\n\nb\n")
  ).toBe("z\na\n\nb\nc\n")
  expect(() => paste({ verb: "Change", code: " gone\n+c\n" }, "a\n")).toThrow(
    "found 0 times"
  )
  expect(
    paste({ verb: "Add to", code: '{\n  "b": 2\n}\n' }, '{\n  "a": 1\n}\n')
  ).toBe('{\n  "a": 1,\n  "b": 2\n}\n')
  expect(() =>
    paste({ verb: "Add to", code: '{\n  "b": 2\n}\n' }, '{"a":1}')
  ).toThrow("found 0 times")
})

test("reads only a path of the code and only packages without a placeholder", () => {
  expect(blocksOf("`pnpm dev`:\n\n```bash\nx\n```\n")).toEqual([])
  const text =
    "  pnpm --filter web add -D a@^1.2 @b/c@2 # why\npnpm add d\npnpm --filter web add e@<version>"
  expect(addedPackages(text).flatMap(({ packages }) => packages)).toEqual([
    "a",
    "@b/c",
    "d",
  ])
})

test.runIf(isTheKit)("the changes in the guides fit the files of today", () => {
  const now = new Map<string, string>()
  for (const block of blocks.filter(({ verb }) => verb)) {
    const before = now.get(block.path) ?? read(block.path)
    now.set(block.path, paste(block, before))
  }
  expect(now.size).toBeGreaterThan(0)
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
  const skills = execFileSync(
    "node",
    ["node_modules/@tanstack/intent/dist/cli.mjs", "list", "--json"],
    { encoding: "utf8" }
  )
  const missing = named.filter(
    (id) => !skills.includes(`"${id}"`) && !added.has(id.split("#")[0] ?? "")
  )
  expect(missing).toEqual([])
}, 30_000)

const plain = (text: string) =>
  text
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replaceAll(/[`*~]/g, "")
    .replaceAll(/\s+/g, " ")
    .trim()

function sentences(text: string) {
  const body = withoutCode(text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ""))
  const paragraphs: string[] = []
  let current = ""
  const flush = () => {
    if (current) paragraphs.push(current)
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
  return paragraphs.flatMap((block) => {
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

test.runIf(website.length)("refuses a name that only the website has", () => {
  const app = website[0] ?? ""
  const parts = `${app}/src/features/guides/components`
  expect(read(`${parts}/guide-body.tsx`)).toContain("GuideBody")
  expect(existsSync(`${app}/guides.ts`)).toBe(true)
  const text = `\`${app}/guides.ts\` \`guide-body.tsx\` \`GuideBody\` \`marked\``
  expect(brokenCodePaths("README.md", text)).toEqual([
    `${app}/guides.ts`,
    "guide-body.tsx",
  ])
  expect(unknownNames("README.md", text)).toEqual(["GuideBody"])
  expect(unknownPackages(text)).toEqual(["marked"])
})
