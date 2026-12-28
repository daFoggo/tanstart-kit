import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"

const code = [
  /^(apps|packages)\/[^/]+\/(src|scripts)\//,
  /^(apps\/[^/]+\/)?vite\.config\.ts$/,
  /^(tooling|patches|\.vite-hooks|\.github\/workflows|\.claude\/hooks)\//,
  /^\.claude\/(settings|sdlc)\.json$/,
  /^\.agents\/hooks\.json$/,
]
const unitTest = /(^|\/)__tests__\//
const testFile = /\.(test|spec)\.tsx?$/
const testStart =
  /^\s*(?:test|it)(?:\.(?:each|for|only|concurrent|runIf|skipIf))*\(/gm
const page = /^apps\/[^/]+\/src\/routes\/(?:.+\/)?[^/_$][^/]*\.tsx$/
const review = /^docs\/sdlc\/[^/]+\/review\.md$/
const spec = /^docs\/sdlc\/[^/]+\/spec\.md$/

const thisCheck = "tooling/check-sdlc.ts"
const lastFolderBeforeTheRules = "docs/sdlc/2026-12-28~"

type Commit = {
  files: string[]
  added: string[]
  message: string
  read: (file: string) => string | undefined
  before: (file: string) => string | undefined
}

const section = (text: string, title: string) =>
  text.split(/^## /m).find((part) => part.startsWith(title)) ?? ""

const isRule = (line = "") => /^\|[\s:|-]+\|\s*$/.test(line)

const bodyRows = (text: string) =>
  text
    .split(/\r?\n/)
    .filter(
      (line, i, lines) =>
        line.startsWith("|") && !isRule(line) && !isRule(lines[i + 1])
    )
    .map((line) =>
      line
        .split(/(?<!\\)\|/)
        .slice(1, -1)
        .map((cell) => cell.trim())
    )

const hasRow = (text: string, name: string, cells: number) =>
  bodyRows(text).some(
    (row) =>
      row.filter(Boolean).length >= cells &&
      row.some((cell) => cell.includes(name))
  )

function pageProblems(pages: string[], records: string[]) {
  const problems = pages
    .filter(
      (file) =>
        !records.some((text) => hasRow(section(text, "Screens"), file, 5))
    )
    .map(
      (file) =>
        `${file} is a new page and needs a row in \`## Screens\` of its review.md: the file, who opens it and why, the states seen, the sizes and themes seen, what was measured.`
    )
  if (
    pages.length > 0 &&
    !records.some((text) =>
      /^Look chosen: (?:existing pattern, *[^\s<]|[^\n,<]+,[^\n,<]+, *[^\s<])/m.test(
        text
      )
    )
  )
    problems.push(
      "A new page needs a line in its review.md: `Look chosen: <base>, <votes>, <what was taken from the others>` or `Look chosen: existing pattern, <the page it follows>`."
    )
  return problems
}

const countTests = (text = "") => text.match(testStart)?.length ?? 0

function testProblems({ files, read, before }: Commit, records: string[]) {
  const gains = files
    .filter((file) => testFile.test(file))
    .map((file) => ({
      file,
      gain: countTests(read(file)) - countTests(before(file)),
    }))
  if (gains.reduce((sum, { gain }) => sum + gain, 0) <= 0) return []
  return gains
    .filter(
      ({ file, gain }) =>
        gain > 0 &&
        !records.some((text) => hasRow(section(text, "Broken once"), file, 3))
    )
    .map(
      ({ file }) =>
        `${file} has new tests. Its review.md needs a row in \`## Broken once\`: the test with this path in backticks, what you took out of the code, what turned red.`
    )
}

function recordProblems(file: string, { read }: Commit) {
  const proof = section(read(file) ?? "", "Proof")
  const passed = bodyRows(proof).flatMap((row) => {
    const result = row.findIndex((cell) => /^\W*PASS\b/.test(cell))
    return result < 0
      ? []
      : [{ name: row[0], evidence: row.slice(result).join(" ") }]
  })
  const problems = passed
    .filter(
      ({ evidence }) =>
        !/`[^`]+`|\]\(|https?:\/\/|[\w-]\.[a-z]\w{1,4}\b/i.test(evidence)
    )
    .map(
      ({ name }) =>
        `${file} says PASS for "${name}" and shows nothing: after the result, name the command and what it printed, the test or the picture, or write NOT RUN.`
    )
  if (
    passed.length > 0 &&
    !/\b(?=[a-f]*\d)(?=\d*[a-f])[0-9a-f]{7,40}\b/.test(proof)
  )
    problems.push(
      `${file}: \`## Proof\` has to name the commit or snapshot that its evidence was made on, by an id with a letter in it (write more of its characters).`
    )
  const unproven = (read(file.replace("review.md", "spec.md")) ?? "")
    .split("\n")
    .find(
      (line) =>
        /\bunproven\b(?!, accepted)/i.test(line) &&
        !line.includes("unproven, accepted")
    )
  if (unproven)
    problems.push(
      `${file} closes a change whose spec still says unproven: "${unproven.slice(0, 80)}". Prove it, or write \`unproven, accepted\` and why.`
    )
  return problems
}

function specProblems({ added, read }: Commit) {
  const line = "Different from what the owner asked:"
  return added
    .filter((file) => spec.test(file))
    .filter((file) => !new RegExp(`${line}[ *]*[^\\s*]`).test(read(file) ?? ""))
    .map(
      (file) =>
        `${file} needs the line "${line}" with what differs, or "nothing".`
    )
}

function reviewProblems({ files, message }: Commit, records: string[]) {
  const changed = files.filter(
    (file) => code.some((pattern) => pattern.test(file)) && !unitTest.test(file)
  )
  if (
    changed.length === 0 ||
    records.length > 0 ||
    /^Sdlc-Lane: S\s*$/m.test(message)
  )
    return []
  return [
    [
      `${changed[0]} changed without an sdlc review.`,
      "Commit docs/sdlc/<date>-<slug>/review.md with the change, or end the message with one of:",
      "  Sdlc-Review: docs/sdlc/<date>-<slug>/review.md   (a review that is already committed, also when you amend)",
      "  Sdlc-Lane: S   (copy, config, styling or a rename: no new logic)",
    ].join("\n"),
  ]
}

export function problem(commit: Commit): string | undefined {
  const { files, added, message, read, before } = commit
  if (/^This reverts commit [0-9a-f]{7,}/m.test(message)) return undefined

  const cited = /^Sdlc-Review: (\S+)\s*$/m.exec(message)?.[1] ?? ""
  const records = [...new Set([...files, cited])].filter(
    (file) => review.test(file) && read(file) !== undefined
  )
  const judged = records.filter(
    (file) => added.includes(file) || file > lastFolderBeforeTheRules
  )
  const texts = (paths: string[]) => paths.map((file) => read(file) ?? "")
  const pages = added.filter((file) => page.test(file) && !unitTest.test(file))
  const bringsTheKitIn =
    files.includes(thisCheck) &&
    read(thisCheck) !== undefined &&
    before(thisCheck) === undefined

  const problems = [
    ...reviewProblems(commit, records),
    ...(bringsTheKitIn ? [] : pageProblems(pages, texts(records))),
    ...(bringsTheKitIn || judged.length === 0
      ? []
      : testProblems(commit, texts(judged))),
    ...judged.flatMap((file) => recordProblems(file, commit)),
    ...specProblems(commit),
  ]
  return problems.length > 0 ? problems.join("\n") : undefined
}

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8" })
const names = (text: string) => text.split("\0").filter(Boolean)
const listing = ["--name-only", "--no-renames", "-z"]
const additions = ["--name-only", "--find-renames", "--diff-filter=A", "-z"]
const reader = (tree: string) => (file: string) => {
  const { status, stdout } = spawnSync(
    "git",
    ["cat-file", "blob", `${tree}:${file}`],
    {
      encoding: "utf8",
      maxBuffer: 1e8,
    }
  )
  return status === 0 ? stdout : undefined
}

function checkMessage(file: string) {
  if (existsSync(git("rev-parse", "--git-path", "MERGE_HEAD").trim())) return []
  return [
    problem({
      files: names(git("diff", "--cached", ...listing)),
      added: names(git("diff", "--cached", ...additions)),
      message: readFileSync(file, "utf8"),
      read: reader(""),
      before: reader("HEAD"),
    }),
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
    const found = problem({
      files,
      added: names(git("show", "--format=", ...additions, commit)),
      message: git("show", "--no-patch", "--format=%B", commit),
      read: reader(commit),
      before: reader(`${commit}^`),
    })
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
