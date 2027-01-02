import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, beforeEach, expect, test } from "vite-plus/test"

import { hasNewCause, needsRehearsal, skipReason } from "../check-push"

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

const nothing = "0".repeat(40)

function change(path: string, text: string) {
  mkdirSync(join(repo, path, ".."), { recursive: true })
  writeFileSync(join(repo, path), text)
  git("add", "--all")
  return commit(`feat: ${text}`)
}

const tree = () => git("rev-parse", "HEAD^{tree}")

test("code goes out only as it was rehearsed", () => {
  const first = change("apps/web/src/a.ts", "one")
  const tried = tree()
  expect(needsRehearsal(nothing, first, [], repo)).toBe(true)
  expect(needsRehearsal(nothing, first, [tried], repo)).toBe(false)
  const second = change("apps/web/src/a.ts", "two")
  expect(needsRehearsal(first, second, [tried], repo)).toBe(true)
  expect(needsRehearsal(nothing, second, [tried], repo)).toBe(true)
})

test("guides and records go out without a rehearsal, also on top of one", () => {
  const guide = change("docs/ui.md", "guide")
  expect(needsRehearsal(nothing, guide, [], repo)).toBe(false)
  change("apps/web/src/a.ts", "one")
  const tried = tree()
  const record = change("docs/sdlc/2027-01-02-x/review.md", "record")
  expect(needsRehearsal(nothing, record, [tried], repo)).toBe(false)
})

test("a rehearsal that git no longer knows does not count", () => {
  const first = change("apps/web/src/a.ts", "one")
  expect(needsRehearsal(nothing, first, ["1".repeat(40)], repo)).toBe(true)
})

test("with no origin/main, all code counts", () => {
  git("update-ref", "-d", "refs/remotes/origin/main")
  const first = change("apps/web/src/a.ts", "one")
  expect(needsRehearsal(nothing, first, [], repo)).toBe(true)
})

test.each([
  [undefined, undefined],
  ["", undefined],
  ["no docker", undefined],
  ["  Docker cannot run on this laptop  ", "Docker cannot run on this laptop"],
])("a push without a rehearsal needs a reason: %s", (given, reason) => {
  expect(skipReason(given)).toBe(reason)
})

test("a guide whose name is not plain ASCII is a guide", () => {
  const guide = change("docs/hướng-dẫn.md", "guide")
  expect(needsRehearsal(nothing, guide, [], repo)).toBe(false)
})

test("the hook lets an old branch move forward to origin/main", () => {
  const old = commit("feat: old")
  git("update-ref", "refs/remotes/origin/main", change("src/a.ts", "one"))
  const main = git("rev-parse", "HEAD")
  const { status } = spawnSync(
    "node",
    [fileURLToPath(new URL("../check-push.ts", import.meta.url))],
    {
      cwd: repo,
      input: `refs/heads/x ${main} refs/heads/x ${old}\n`,
      env: { ...process.env, REHEARSE_SKIP: "" },
    }
  )
  expect(status).toBe(0)
})
