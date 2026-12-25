import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test"

import { fingerprint, impact, report } from "../graph"

const node = (id: string, file?: string) => ({ id, source_file: file })
const graph = {
  nodes: [
    node("session", "lib/session.ts"),
    node("requireSession", "lib/session.ts"),
    node("functions", "features/a/functions.ts"),
    node("getA", "features/a/functions.ts"),
    node("queries", "features/a/queries.ts"),
    node("other", "features/b/queries.ts"),
    node("test", "lib/__tests__/session.test.ts"),
    node("react"),
  ],
  links: [
    { source: "session", target: "requireSession" },
    { source: "functions", target: "requireSession" },
    { source: "queries", target: "getA" },
    { source: "getA", target: "queries" },
    { source: "test", target: "session" },
    { source: "session", target: "react" },
  ],
}

describe("impact", () => {
  test("follows files, not symbols, and survives a cycle", () => {
    expect(impact(graph, "lib/session.ts")).toEqual({
      direct: ["features/a/functions.ts", "lib/__tests__/session.test.ts"],
      indirect: ["features/a/queries.ts"],
    })
  })

  test("keeps files of the same name apart", () => {
    expect(impact(graph, "features/b/queries.ts")).toEqual({
      direct: [],
      indirect: [],
    })
  })

  test("knows when a file is not in the graph", () => {
    expect(impact(graph, "lib/nope.ts")).toBeUndefined()
  })
})

test("the report puts tests apart and leaves out empty groups", () => {
  expect(
    report("lib/a.ts", {
      direct: ["lib/b.ts", "lib/__tests__/a.test.ts"],
      indirect: ["e2e/a.spec.ts"],
    })
  ).toBe(
    [
      "3 files depend on lib/a.ts",
      "direct:",
      "  lib/b.ts",
      "tests:",
      "  e2e/a.spec.ts",
      "  lib/__tests__/a.test.ts",
      "Every import is counted, except by routeTree.gen.ts and typeof import(). For those, vi.mock, globs and names in strings, use git grep.",
    ].join("\n")
  )
  expect(report("lib/a.ts", { direct: [], indirect: [] })).toBe(
    [
      "0 files depend on lib/a.ts",
      "Every import is counted, except by routeTree.gen.ts and typeof import(). For those, vi.mock, globs and names in strings, use git grep.",
    ].join("\n")
  )
})

describe("fingerprint", () => {
  let repo: string
  const write = (file: string, text: string) => {
    writeFileSync(join(repo, file), text)
  }

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), "graph-"))
    execFileSync("git", ["init", "-q"], { cwd: repo })
    mkdirSync(join(repo, "apps"))
    write("apps/a.ts", "1")
  })

  afterEach(() => {
    rmSync(repo, { recursive: true, force: true })
  })

  test("stays the same until code is added, changed or removed", () => {
    const first = fingerprint(repo)
    write("notes.md", "not code")
    expect(fingerprint(repo)).toBe(first)

    write("apps/b.ts", "1")
    const added = fingerprint(repo)
    expect(added).not.toBe(first)

    write("apps/b.ts", "changed")
    const changed = fingerprint(repo)
    expect(changed).not.toBe(added)

    execFileSync("git", ["add", "-A"], { cwd: repo })
    rmSync(join(repo, "apps/b.ts"))
    expect(fingerprint(repo)).toBe(first)
  })
})
