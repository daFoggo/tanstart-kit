import { expect, test } from "vite-plus/test"

import config from "../../.claude/sdlc.json" with { type: "json" }

const isDenied = (command: string) =>
  config.denyBash.some(({ pattern }) => new RegExp(pattern).test(command))

test.each([
  "git reset --hard",
  "git --no-pager reset --hard",
  "git -C '' reset --hard",
  "git clean -fd",
  "git stash drop",
  "git push --force",
  "git --git-dir=x push -f",
  "git --git-dir x push -f",
  "git push origin +main",
  "git push origin +HEAD:main",
])("the hook refuses %s", (command) => {
  expect(isDenied(command)).toBe(true)
})

test.each([
  "git push --force-with-lease",
  "git push origin main",
  "git --no-pager log --format=%h+%s",
  "git reset --soft HEAD",
  "git clean -n",
  "git stash push -m x",
])("the hook allows %s", (command) => {
  expect(isDenied(command)).toBe(false)
})
