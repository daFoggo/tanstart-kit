import { execFileSync } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, expect, test } from "vite-plus/test"

import { hasNewCause } from "../check-push"

const cause =
  "CI-Cause: Linux rounds each letter to a whole pixel, seen in the container"

let repo = ""

const git = (...args: string[]) =>
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd: repo, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
  ).trim()

function commit(message: string) {
  git("commit", "--allow-empty", "--no-verify", "-m", message)
  return git("rev-parse", "HEAD")
}

const mainMoves = (message: string) => {
  git("checkout", "-q", "--detach", "origin/main")
  git("update-ref", "refs/remotes/origin/main", commit(message))
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "check-push-"))
  git("init", "-q")
  git("update-ref", "refs/remotes/origin/main", commit("feat: start"))
})

afterEach(() => rmSync(repo, { recursive: true, force: true }))

test("a new commit names the cause", () => {
  const red = commit("feat: menu")
  const fixed = commit(`fix: menu\n\n${cause}`)
  expect(hasNewCause(red, fixed, repo)).toBe(true)
})

test.each([
  ["a guess", "fix: menu"],
  ["a cause without words", "fix: menu\n\nCI-Cause: flaky"],
])("%s is no cause", (_, message) => {
  const red = commit("feat: menu")
  expect(hasNewCause(red, commit(message), repo)).toBe(false)
})

test("a cause that another branch brought to main does not count", () => {
  const red = commit("feat: menu")
  mainMoves(`fix: footer\n\n${cause}`)
  commit("feat: menu")
  expect(hasNewCause(red, commit("fix: guess"), repo)).toBe(false)
})

test("a cause that did not help does not count again after a rebase", () => {
  const red = commit(`fix: menu\n\n${cause}`)
  mainMoves("feat: footer")
  commit(`fix: menu, on the new footer\n\n${cause}`)
  expect(hasNewCause(red, commit("fix: guess"), repo)).toBe(false)
})
