import { execFileSync } from "node:child_process"
import { appendFileSync } from "node:fs"

export function scopeOf(changed: string[], isTested: boolean) {
  if (isTested) return "nothing"
  return changed.length > 0 && changed.every((path) => path.endsWith(".md"))
    ? "guides"
    : "all"
}

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: "utf8" }).trim()

function wasTestedInItsPullRequest(repository: string, commit: string) {
  const api = (path: string, jq: string) =>
    run("gh", "api", `repos/${repository}/${path}`, "--jq", jq)
  const head = api(`commits/${commit}/pulls`, ".[0].head.sha // empty")
  if (!head) return false
  const isSameTree =
    api(`git/commits/${head}`, ".tree.sha") ===
    run("git", "rev-parse", `${commit}^{tree}`)
  return (
    isSameTree &&
    api(
      `actions/workflows/ci.yml/runs?head_sha=${head}&event=pull_request&status=success`,
      ".total_count"
    ) !== "0"
  )
}

if (import.meta.main) {
  const { GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_OUTPUT } = process.env
  const [event, base] = process.argv.slice(2)
  if (!GITHUB_REPOSITORY || !GITHUB_SHA || !GITHUB_OUTPUT || !base)
    throw new Error(
      "Usage, in GitHub Actions: node tooling/ci-scope.ts <event> <base>"
    )
  let scope = "all"
  try {
    scope = scopeOf(
      run("git", "diff", "--name-only", "--no-renames", base, GITHUB_SHA)
        .split("\n")
        .filter(Boolean),
      event === "push" &&
        wasTestedInItsPullRequest(GITHUB_REPOSITORY, GITHUB_SHA)
    )
  } catch (error) {
    console.error("Could not tell what changed, so everything runs.", error)
  }
  process.stdout.write(`To test: ${scope}\n`)
  appendFileSync(GITHUB_OUTPUT, `scope=${scope}\n`)
}
