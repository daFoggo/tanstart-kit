import { globSync, readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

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
