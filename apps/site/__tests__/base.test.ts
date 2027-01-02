import { spawnSync } from "node:child_process"

import { expect, test } from "vite-plus/test"

const name =
  "apps/site|--filter[ =]site\\b|\\bsite#|public-secret-of|sample\\.invalid"
const mayNameIt = [
  "apps/site",
  "docs/sdlc",
  "package.json",
  "pnpm-lock.yaml",
  "apps/web/vercel.json",
  ".github/workflows/reset.yml",
].map((path) => `:(top,exclude)${path}`)

test("nothing that stays after the reset names this app", () => {
  const { stdout, status } = spawnSync(
    "git",
    ["grep", "--untracked", "-lE", name, "--", ":/", ...mayNameIt],
    { encoding: "utf8" }
  )
  expect(stdout).toBe("")
  // why: Git answers 1 when it searched and found nothing, https://git-scm.com/docs/git-grep
  expect(status).toBe(1)
})
