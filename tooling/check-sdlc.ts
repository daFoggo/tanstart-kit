import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

const code = [
  /^(apps|packages)\/[^/]+\/(src|scripts)\//,
  /^(apps\/[^/]+\/)?vite\.config\.ts$/,
  /^(tooling|patches|\.vite-hooks|\.github\/workflows|\.claude\/hooks)\//,
  /^\.claude\/(settings|sdlc)\.json$/,
  /^\.agents\/hooks\.json$/,
]
const test = /(^|\/)__tests__\//
const review = /^docs\/sdlc\/[^/]+\/review\.md$/

export function problem(
  files: string[],
  message: string,
  isCommitted: (file: string) => boolean
): string | undefined {
  const changed = files.filter(
    (file) => code.some((pattern) => pattern.test(file)) && !test.test(file)
  )
  if (changed.length === 0) return undefined
  if (/^Sdlc-Lane: S\s*$/m.test(message)) return undefined
  if (/^This reverts commit [0-9a-f]{7,}/m.test(message)) return undefined

  const cited = /^Sdlc-Review: (\S+)\s*$/m.exec(message)?.[1] ?? ""
  if ([...files, cited].some((file) => review.test(file) && isCommitted(file)))
    return undefined

  return [
    `${changed[0]} changed without an sdlc review.`,
    "Commit docs/sdlc/<date>-<slug>/review.md with the change, or end the message with one of:",
    "  Sdlc-Review: docs/sdlc/<date>-<slug>/review.md   (a review that is already committed, also when you amend)",
    "  Sdlc-Lane: S   (copy, config, styling or a rename: no new logic)",
  ].join("\n")
}

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" })
const names = (text: string) => text.split("\0").filter(Boolean)
const listing = ["--name-only", "--no-renames", "-z"]

function checkMessage(file: string) {
  if (existsSync(git("rev-parse", "--git-path", "MERGE_HEAD").trim())) return []
  return [
    problem(
      names(git("diff", "--cached", ...listing)),
      readFileSync(file, "utf8"),
      (path) => git("--literal-pathspecs", "ls-files", "--", path) !== ""
    ),
  ]
}

function isActionUpdate(commit: string, files: string[]) {
  return (
    git("show", "--no-patch", "--format=%an", commit).trim() ===
      "dependabot[bot]" &&
    files.every((file) => file.startsWith(".github/workflows/"))
  )
}

function checkRange(base: string) {
  const known = !/^0*$/.test(base)
  if (known && spawnSync("git", ["cat-file", "-e", `${base}^{commit}`]).status)
    return [
      `Commit ${base} is not in this clone, so its range cannot be checked.`,
    ]
  const range = known ? [`${base}..HEAD`] : ["-1", "HEAD"]
  const commits = git("rev-list", "--no-merges", ...range).split("\n")
  return commits.filter(Boolean).map((commit) => {
    const files = names(git("show", "--format=", ...listing, commit))
    if (isActionUpdate(commit, files)) return undefined
    const found = problem(
      files,
      git("show", "--no-patch", "--format=%B", commit),
      (path) => git("ls-tree", "--name-only", commit, "--", path) !== ""
    )
    return found && `${commit.slice(0, 7)}: ${found}`
  })
}

if (process.argv[1]?.endsWith("check-sdlc.ts")) {
  const [mode, value = ""] = process.argv.slice(2)
  const problems = (
    mode === "message" ? checkMessage(value) : checkRange(value)
  ).filter((found) => found !== undefined)
  for (const found of problems) console.error(found)
  if (problems.length > 0) process.exitCode = 1
}
