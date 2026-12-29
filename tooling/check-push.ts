import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

const cause = /^CI-Cause: \S.{19,}$/m

export function refusePush(lastRun: string, messages: string) {
  if (lastRun !== "failure" || cause.test(messages)) return ""
  return `CI failed on what this branch last pushed, and no new commit says why.
Reproduce the fault here (what draws text: in a Linux container), fix its cause, then name it in the commit:

CI-Cause: <what was wrong, and how you saw it here>

More: docs/testing.md#before-you-push`
}

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 10_000,
  }).trim()

if (import.meta.main) {
  for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const [, local = "", , remote = ""] = line.split(" ")
    if (/^0+$/.test(local) || /^0+$/.test(remote)) continue
    let problem = ""
    try {
      problem = refusePush(
        run(
          "gh",
          "api",
          `repos/{owner}/{repo}/actions/workflows/ci.yml/runs?head_sha=${remote}`,
          "--jq",
          '.workflow_runs[0].conclusion // ""'
        ),
        run("git", "log", "--format=%B", `${remote}..${local}`)
      )
    } catch {
      console.error("GitHub did not say how the last run of CI ended.")
    }
    if (problem) {
      console.error(problem)
      process.exitCode = 1
    }
  }
}
