import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { expect, test } from "@playwright/test"

const isOwnChange =
  /^( D apps\/site\/.*| D apps\/web\/vercel\.json| M package\.json| M pnpm-lock\.yaml)$/

test("the last commit passes all checks without this website, and with the code of the guides", () => {
  test.skip(
    !process.env.CI || test.info().repeatEachIndex > 0,
    "takes minutes: runs once in CI and in a rehearsal, or here with CI=1"
  )
  test.setTimeout(900_000)
  const folder = mkdtempSync(join(tmpdir(), "reset-"))
  const run = (command: string, ...options: string[]) => {
    const { status, stdout, stderr, error } = spawnSync(command, options, {
      cwd: folder,
      encoding: "utf8",
      shell: command === "pnpm",
      maxBuffer: 64_000_000,
    })
    if (status !== 0) {
      throw new Error(
        `${command} ${options.join(" ")} failed\n${stdout}\n${stderr}`,
        { cause: error }
      )
    }
    return stdout
  }
  try {
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      encoding: "utf8",
    }).trim()
    run("git", "init", "-q", "-b", "main")
    for (const [name, value] of [
      ["core.symlinks", "true"],
      ["core.autocrlf", "false"],
      ["user.name", "t"],
      ["user.email", "t@example.com"],
      ["commit.gpgsign", "false"],
    ] as const) {
      run("git", "config", name, value)
    }
    run("git", "fetch", "-q", "--depth=1", top, "HEAD")
    run("git", "checkout", "-q", "FETCH_HEAD", "--", ".")
    run("git", "commit", "-q", "-m", "chore: start")
    run("pnpm", "install", "--frozen-lockfile")
    run("pnpm", "reset-project")

    const changed = run("git", "status", "--porcelain").split("\n")
    expect(
      changed.filter((line) => line !== "" && !isOwnChange.test(line))
    ).toEqual([])
    expect(existsSync(join(folder, "apps/site"))).toBe(false)
    expect(existsSync(join(folder, "apps/web/vercel.json"))).toBe(false)
    expect(readFileSync(join(folder, "package.json"), "utf8")).not.toContain(
      "reset-project"
    )
    expect(run("git", "diff", "--numstat", "pnpm-lock.yaml")).toMatch(/^0\t/)
    for (const script of ["check", "knip", "test", "build"]) run("pnpm", script)

    run("git", "add", "-A")
    run("git", "commit", "-q", "-m", "chore: reset", "-m", "Sdlc-Lane: S")
    run("node", "tooling/guide-code.ts")
    for (const script of ["check", "knip", "test"]) run("pnpm", script)
  } finally {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
  }
})
