import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

import { changedFiles } from "./ci-scope.ts"
import { rehearsedTrees } from "./rehearse.ts"

const run = (command: string, args: string[], cwd = process.cwd()) =>
  execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 10_000,
  }).trim()

const causes = (cwd: string, ...range: string[]) =>
  run("git", ["log", "--format=%B", ...range], cwd).match(
    /^CI-Cause: \S.{19,}$/gm
  ) ?? []

export function hasNewCause(remote: string, local: string, cwd?: string) {
  const here = cwd ?? process.cwd()
  const used = new Set(causes(here, remote))
  return causes(here, local, "--not", remote, "origin/main").some(
    (cause) => !used.has(cause)
  )
}

const isGone = (commit: string) => /^0+$/.test(commit)

const emptyTree = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"

const changesCode = (cwd: string, from: string, to: string) => {
  try {
    return changedFiles(from, to, cwd).some((path) => !path.endsWith(".md"))
  } catch {
    return true
  }
}

const forkPoint = (cwd: string, commit: string) => {
  try {
    return run("git", ["merge-base", "origin/main", commit], cwd)
  } catch {
    return emptyTree
  }
}

const isOnMain = (commit: string) => {
  try {
    run("git", ["merge-base", "--is-ancestor", commit, "origin/main"])
    return true
  } catch {
    return false
  }
}

export function needsRehearsal(
  remote: string,
  local: string,
  rehearsed: string[],
  cwd = process.cwd()
) {
  const pushed = isGone(remote) ? forkPoint(cwd, local) : remote
  return (
    changesCode(cwd, pushed, local) &&
    !rehearsed.some((tree) => !changesCode(cwd, tree, local))
  )
}

export const skipReason = (reason = "") =>
  reason.trim().length >= 20 ? reason.trim() : undefined

const lastRun = (commit: string) =>
  run("gh", [
    "api",
    `repos/{owner}/{repo}/actions/workflows/ci.yml/runs?head_sha=${commit}`,
    "--jq",
    '.workflow_runs[0].conclusion // ""',
  ])

if (import.meta.main) {
  const skipped = skipReason(process.env.REHEARSE_SKIP)
  for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const [, local = "", , remote = ""] = line.split(" ")
    if (isGone(local) || isOnMain(local)) continue
    if (needsRehearsal(remote, local, rehearsedTrees())) {
      if (skipped) console.error(`Pushed without a rehearsal: ${skipped}`)
      else {
        console.error(`What you push has code that was not rehearsed in the image of CI. Commit it, then run:

pnpm rehearse [names of e2e files that open what you changed]

If Docker cannot run here, say why (20 characters or more) and push again:

REHEARSE_SKIP="<why>" git push    (PowerShell: $env:REHEARSE_SKIP="<why>"; git push)

More: docs/testing.md#before-you-push`)
        process.exitCode = 1
        continue
      }
    }
    if (isGone(remote)) continue
    try {
      if (lastRun(remote) !== "failure" || hasNewCause(remote, local)) continue
      console.error(`CI failed on what this branch last pushed, and no new commit says why.
Reproduce the fault here (pnpm rehearse <e2e file> draws text as CI does), fix its cause, then name it in the commit:

CI-Cause: <what was wrong, and how you saw it here>

More: docs/testing.md#before-you-push`)
      process.exitCode = 1
    } catch {
      console.error(
        "Could not tell how the last run of CI ended, so the push goes out."
      )
    }
  }
}
