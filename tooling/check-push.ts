import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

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

const lastRun = (commit: string) =>
  run("gh", [
    "api",
    `repos/{owner}/{repo}/actions/workflows/ci.yml/runs?head_sha=${commit}`,
    "--jq",
    '.workflow_runs[0].conclusion // ""',
  ])

const isGone = (commit: string) => /^0+$/.test(commit)

if (import.meta.main) {
  for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const [, local = "", , remote = ""] = line.split(" ")
    if (isGone(local) || isGone(remote)) continue
    try {
      if (lastRun(remote) !== "failure" || hasNewCause(remote, local)) continue
      console.error(`CI failed on what this branch last pushed, and no new commit says why.
Reproduce the fault here (what draws text: in a Linux container), fix its cause, then name it in the commit:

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
