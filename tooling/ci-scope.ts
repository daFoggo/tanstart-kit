import { execFileSync } from "node:child_process"
import { appendFileSync } from "node:fs"

type Read = (path: string, jq: string) => string

const isGreen = (read: Read, commit: string, event = "") =>
  Number(
    read(
      `actions/workflows/ci.yml/runs?head_sha=${commit}&status=success${event && `&event=${event}`}`,
      ".total_count"
    )
  ) > 0

function wasTestedInItsPullRequest(read: Read, commit: string, tree: string) {
  const head = read(`commits/${commit}/pulls`, ".[0].head.sha // empty")
  return (
    head !== "" &&
    read(`git/commits/${head}`, ".tree.sha") === tree &&
    isGreen(read, head, "pull_request")
  )
}

export function scopeOf(
  read: Read,
  push: {
    event: string
    base: string
    commit: string
    tree: string
    changed: string[]
  }
) {
  if (
    push.event === "push" &&
    wasTestedInItsPullRequest(read, push.commit, push.tree)
  )
    return "nothing"
  const areGuides =
    push.changed.length > 0 &&
    push.changed.every((path) => path.endsWith(".md"))
  return areGuides && isGreen(read, push.base) ? "guides" : "all"
}

const imageCode =
  /^(Dockerfile$|\.dockerignore$|\.gitignore$|package\.json$|pnpm-lock\.yaml$|pnpm-workspace\.yaml$|tsconfig\.json$|vite\.config\.ts$|patches\/|\.github\/workflows\/|tooling\/(check-image\.sh|ci-scope\.ts)$|(apps|packages)\/[^/]+\/(package\.json$|vite\.config\.ts$|public\/)|apps\/[^/]+\/(src\/(server|start|env\.server)\.ts|\.env\.example)$|packages\/(auth|core)\/src\/env\.server\.ts$|packages\/core\/src\/request\/)/

export const buildsImages = (changed: string[]) =>
  changed.length === 0 || changed.some((path) => imageCode.test(path))

export const changedFiles = (from: string, to: string, cwd = process.cwd()) =>
  execFileSync("git", ["diff", "--name-only", "--no-renames", "-z", from, to], {
    cwd,
    encoding: "utf8",
    stdio: "pipe",
    timeout: 10_000,
  })
    .split("\0")
    .filter(Boolean)

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: "utf8" }).trim()

if (import.meta.main) {
  const { GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_OUTPUT } = process.env
  const [event, base] = process.argv.slice(2)
  if (!GITHUB_REPOSITORY || !GITHUB_SHA || !GITHUB_OUTPUT || !event || !base)
    throw new Error(
      "Usage, in GitHub Actions: node tooling/ci-scope.ts <event> <base>"
    )
  let scope = "all"
  let images = true
  try {
    const changed = changedFiles(base, GITHUB_SHA)
    images = buildsImages(changed)
    scope = scopeOf(
      (path, jq) =>
        run("gh", "api", `repos/${GITHUB_REPOSITORY}/${path}`, "--jq", jq),
      {
        event,
        base,
        commit: GITHUB_SHA,
        tree: run("git", "rev-parse", `${GITHUB_SHA}^{tree}`),
        changed,
      }
    )
  } catch (error) {
    console.error("Could not tell what changed, so everything runs.", error)
  }
  process.stdout.write(`To test: ${scope}\n`)
  appendFileSync(GITHUB_OUTPUT, `scope=${scope}\nimages=${images}\n`)
}
