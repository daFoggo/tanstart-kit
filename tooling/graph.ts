import { execFileSync, spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join, relative, resolve } from "node:path"

const VERSION = "0.9.133"
const GRAPH = "graphify-out/graph.json"
const STAMP = "graphify-out/.fingerprint"

type Graph = {
  nodes: { id: string; source_file?: string }[]
  links: { source: string; target: string }[]
}
type Impact = { direct: string[]; indirect: string[] }

export function impact(graph: Graph, file: string): Impact | undefined {
  const fileOf = new Map(graph.nodes.map((node) => [node.id, node.source_file]))
  if (!graph.nodes.some((node) => node.source_file === file)) return undefined

  const dependents = new Map<string, Set<string>>()
  for (const { source, target } of graph.links) {
    const from = fileOf.get(source)
    const to = fileOf.get(target)
    if (!from || !to || from === to) continue
    dependents.set(to, (dependents.get(to) ?? new Set()).add(from))
  }

  const reached = new Set([file])
  for (const next of reached) {
    for (const dependent of dependents.get(next) ?? []) reached.add(dependent)
  }
  reached.delete(file)

  const direct = dependents.get(file) ?? new Set()
  const sorted = [...reached].toSorted()
  return {
    direct: sorted.filter((path) => direct.has(path)),
    indirect: sorted.filter((path) => !direct.has(path)),
  }
}

const isTest = (path: string) => /(^|\/)(__tests__|e2e)\//.test(path)
const isCode = (path: string) => !isTest(path)

export function report(file: string, { direct, indirect }: Impact) {
  const groups = {
    direct: direct.filter(isCode),
    indirect: indirect.filter(isCode),
    tests: [...direct, ...indirect].filter(isTest).toSorted(),
  }
  return [
    `${direct.length + indirect.length} files depend on ${file}`,
    ...Object.entries(groups)
      .filter(([, paths]) => paths.length > 0)
      .map(([name, paths]) => [`${name}:`, ...paths].join("\n  ")),
    "Every import is counted, except by routeTree.gen.ts and typeof import(). For those, vi.mock, globs and names in strings, use git grep.",
  ].join("\n")
}

export function fingerprint(root: string) {
  const files = execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      "apps",
      "packages",
      "tooling",
      ".graphifyignore",
    ],
    { cwd: root, encoding: "utf8" }
  )
  const hash = createHash("sha256").update(VERSION)
  for (const file of new Set(files.split("\0").toSorted())) {
    const stat = statSync(join(root, file), { throwIfNoEntry: false })
    if (stat?.isFile()) hash.update(`${file}\0${stat.size}\0${stat.mtimeMs}\0`)
  }
  return hash.digest("hex")
}

function graphify(args: string[]) {
  const { error, status, stdout, stderr } = spawnSync(
    "uvx",
    [
      "--quiet",
      "--python",
      "3.13",
      "--from",
      `graphifyy==${VERSION}`,
      "graphify",
      ...args,
    ],
    {
      encoding: "utf8",
      env: {
        // why: packaged Windows apps redirect AppData, which breaks uv's Python links there, https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes
        UV_PYTHON_INSTALL_DIR: join(homedir(), ".local/share/uv/python"),
        ...process.env,
        GRAPHIFY_BACKEND: "none",
        GRAPHIFY_QUERY_LOG_DISABLE: "1",
      },
    }
  )
  if (error) {
    throw new Error(
      "pnpm graph needs uv: https://docs.astral.sh/uv/getting-started/installation/ (Windows: winget install astral-sh.uv). Until then, use git grep."
    )
  }
  if (status !== 0) throw new Error(`graphify failed:\n${stdout}${stderr}`)
}

function refresh() {
  const current = fingerprint(".")
  const isFresh =
    existsSync(GRAPH) &&
    existsSync(STAMP) &&
    readFileSync(STAMP, "utf8") === current
  if (isFresh) return
  graphify(["update", ".", "--no-cluster", "--force"])
  writeFileSync(STAMP, current)
}

function showImpact(path: string) {
  const file = relative(".", resolve(path)).replaceAll("\\", "/")
  const graph: Graph = JSON.parse(readFileSync(GRAPH, "utf8"))
  const found = impact(graph, file)
  if (!found) {
    throw new Error(
      `${file} is not in the graph, which holds the code under apps, packages and tooling. Give a file path; use git grep for anything else.`
    )
  }
  process.stdout.write(`${report(file, found)}\n`)
}

if (process.argv[1]?.endsWith("graph.ts")) {
  const [command, path] = process.argv.slice(2)
  try {
    if (command !== "impact" || !path) {
      throw new Error("Usage: pnpm graph impact <file>")
    }
    refresh()
    showImpact(path)
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
