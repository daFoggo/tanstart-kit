import { existsSync, globSync, readFileSync, readlinkSync } from "node:fs"
import { basename, dirname, matchesGlob } from "node:path"

import { expect, test } from "vite-plus/test"

import config from "../../.claude/sdlc.json" with { type: "json" }

const files = globSync(".agents/skills/*/SKILL.md")

test("no skill runs npx while it loads: sdlc.json refuses it, so write `pnpm dlx`", () => {
  expect(files.length).toBeGreaterThan(0)
  expect(
    files.filter((file) => /!`[^`]*\bnpx\b/.test(readFileSync(file, "utf8")))
  ).toEqual([])
})

test("the shadcn skill names the package it reads: at the root of the workspace the command fails", () => {
  const text = readFileSync(".agents/skills/shadcn/SKILL.md", "utf8")
  expect(/!`(.+)`/.exec(text)?.[1]).toMatch(/ -c packages\/ui$/)
})

function linkOf(name: string) {
  try {
    return readlinkSync(`.claude/skills/${name}`).replaceAll("\\", "/")
  } catch {
    return "no link"
  }
}

test("Claude Code reads every skill through a relative link: the installer leaves a junction on Windows, which git stores as copies", () => {
  const names = files.map((file) => basename(dirname(file)))
  expect(
    names.filter((name) => linkOf(name) !== `../../.agents/skills/${name}`),
    "On Windows, turn on Developer Mode, then run: git config core.symlinks true && git checkout -- .claude/skills"
  ).toEqual([])
})

const uiFlow = readFileSync(".agents/skills/ui-flow/SKILL.md", "utf8")

function wrongNames(text: string) {
  return [...text.matchAll(/`(\/?)([a-z]+(?:-[a-z]+)*)`/g)]
    .filter(([, slash, name]) => {
      const file = `.agents/skills/${name}/SKILL.md`
      if (!existsSync(file)) return true
      const isManual = /^disable-model-invocation: true$/m.test(
        readFileSync(file, "utf8")
      )
      return isManual !== (slash === "/")
    })
    .map(([token]) => token)
}

test("ui-flow names only installed skills, with a slash when only a person can start one", () => {
  expect(
    wrongNames(
      "`better-ui` `/viewport-audit` `viewport-audit` `/better-ui` `gone`"
    )
  ).toEqual(["`viewport-audit`", "`/better-ui`", "`gone`"])
  expect(uiFlow).toContain("`better-interface`")
  expect(wrongNames(uiFlow)).toEqual([])
})

test("ui-flow stays short: it is read on every interface request", () => {
  expect(uiFlow.split(/\s+/).length).toBeLessThan(700)
})

const routed = (request: string) =>
  config.routes
    .filter(({ when }) => new RegExp(when, "iu").test(request))
    .flatMap(({ skills }) => skills)

test("the provider of a new screen is ui-flow", () => {
  expect(config.providers["ui-new"]).toBe("ui-flow")
})

test.each([
  "từ từ, chỗ ui ấy, vì đây là base, t chỉ cần m làm ui nó cơ bản thôi",
  "hm, nếu khó quá để setup layout phù hợp, t cho phép m làm sidebar layout",
  "các màu muted hay foreground,... bị mất hay trùng màu rồi thì phải?",
  "nhìn sơ t đã thấy có mấy chỗ border radius bị sai rồi",
  "tăng kích cỡ cái block ở landing",
  "cái button back to login kìa",
  "language, theme toggle đâu?",
  "thêm trang hoá đơn",
  "Build a new page for invoices",
  "Add a page for invoices",
  "Create a settings page",
  "Add a new invoices page",
  "Redo the interface of the orders list",
  "Polish the sidebar",
  "sửa lại giao diện trang đơn hàng",
  "Improve the dashboard layout",
  "write a landing page",
  "Cập nhật trang cài đặt",
  "make the site header smaller",
  "make the header sticky",
  "the header is broken",
  "sửa header",
  "header bị lệch",
  "design a new card for the order list",
  "new page for invoices",
  "make the buttons bigger",
  "the sidebar overlaps the content",
  "The spacing is off",
  "nút này to quá",
  "Update the settings page",
  "Implement the settings page",
])("an interface request gets the skill: %s", (request) => {
  expect(routed(request)).toEqual(["@ui-new"])
})

test.each([
  "ko cần redis bây giờ vì chạy có 1 backend thôi",
  "trươc đó t có giao cả task audit perfomance & pattern thì chỗ đó ra sao rồi",
  "mùi này do cache, đui quá",
  "build a requirement for the guild",
  "make the page load faster",
  "Add the page size to the orders API",
  "which UI library does this repo use?",
  "explain the layout of the monorepo",
  "the colors of the CI log are hard to read",
  "trim the ui-flow skill and docs/ui.md",
  "add a test for the UI package exports",
  "change the authorization header",
  "fix the CORS header",
  "change the content-type header",
  "add a cache-control header",
  "implement the card payment API",
  "fix the header parsing in the API",
])("another request does not: %s", (request) => {
  expect(routed(request)).toEqual([])
})

test.each([
  "t cần audit luôn cả codebase bằng cách skill codebase design. rõ ràng t nhớ sdlc quy trình có các cái liên quan tới việc reflect,... để rút ra kinh nghiệm",
  "Draw the lessons of today",
])("a request for lessons gets reflect: %s", (request) => {
  expect(routed(request)).toEqual(["reflect"])
})

const mapped = (file: string) =>
  config.skills.some(
    ({ glob, skill }) =>
      skill === "ui-flow" && glob.some((pattern) => matchesGlob(file, pattern))
  )

test("every file that draws a screen asks for ui-flow before the first edit", () => {
  const screens = globSync(
    [
      "{apps,packages}/*/src/**/components/**/*.tsx",
      "packages/ui/src/custom/*.tsx",
      "apps/*/src/routes/**/*.tsx",
      "apps/keycloak-theme/src/login/**/*.tsx",
    ],
    { exclude: ["**/paraglide/**", "packages/ui/src/components/**"] }
  ).map((file) => file.replaceAll("\\", "/"))
  expect(screens.length).toBeGreaterThan(40)
  expect(screens.filter((file) => !mapped(file))).toEqual([])
  expect(mapped("apps/web/src/routes/api/health.ts")).toBe(false)
  expect(mapped("apps/web/src/features/auth/functions.ts")).toBe(false)
})
