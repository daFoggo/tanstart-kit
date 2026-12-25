import { execFileSync } from "node:child_process"
import { existsSync, globSync, readFileSync } from "node:fs"
import { basename, dirname, join } from "node:path"

import { expect, test } from "vite-plus/test"

const skillFiles = globSync(
  ".agents/skills/{tanstart-base,verify-web}/SKILL.md"
)
const files = [
  "AGENTS.md",
  "CLAUDE.md",
  "README.md",
  "REVIEW.md",
  ...globSync("docs/*.md"),
  ...globSync(".claude/rules/*.md"),
  ...skillFiles,
]

const read = (file: string) => readFileSync(file, "utf8")
const withoutCode = (text: string) => text.replaceAll(/^```[\s\S]*?^```/gm, "")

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

test("our skills follow the Agent Skills format", () => {
  expect(skillFiles).toHaveLength(2)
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
