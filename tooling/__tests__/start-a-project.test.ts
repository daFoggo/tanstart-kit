import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { expect, test } from "vite-plus/test"

const isTheKit = /"name": "tanstart-kit"/.test(
  readFileSync("package.json", "utf8")
)
const guide = readFileSync("docs/start-a-project.md", "utf8")
const [steps = ""] = guide.split("\n## Bring a later fix in")
const commands = [...steps.matchAll(/^ *(git .+?)(?: +#.*)?$/gm)].map(
  ([, command = ""]) => command
)

const git = (...args: string[]) =>
  execFileSync("git", args, { encoding: "utf8", stdio: "pipe" })

test.runIf(isTheKit)(
  "the Git commands of the guide start a project whose first commit is accepted",
  () => {
    const folder = mkdtempSync(join(tmpdir(), "start-a-project-"))
    const project = join(folder, "project")
    const kit = join(folder, "kit.git")
    try {
      git("init", "--bare", kit)
      git("push", "--no-verify", kit, "HEAD:refs/heads/main")
      git("init", "-b", "main", project)
      for (const [name, value] of [
        ["user.name", "t"],
        ["user.email", "t@example.com"],
        ["commit.gpgsign", "false"],
        [
          `url.${kit.replaceAll("\\", "/")}.insteadOf`,
          "https://github.com/daFoggo/tanstart-kit.git",
        ],
      ] as const) {
        git("-C", project, "config", name, value)
      }
      git("-C", project, "commit", "--allow-empty", "-m", "chore: start")

      expect(commands.length).toBeGreaterThan(5)
      for (const command of commands) {
        // why: Git runs an alias with "!" in its own shell, also on Windows, https://git-scm.com/docs/git-config#Documentation/git-config.txt-alias
        git("-C", project, "-c", `alias.guide=!${command}`, "guide")
      }

      const records = git("-C", project, "ls-files", "docs/sdlc")
      expect(records).not.toMatch(/docs\/sdlc\/2/)
      expect(records).toMatch(/lessons\.md\n/)
      expect(records).toMatch(/debt\.md\n/)
      expect(existsSync(join(project, "package.json"))).toBe(true)
      expect(git("-C", project, "log", "-1", "--format=%B")).toContain(
        "start from tanstart-kit"
      )
      execFileSync("node", ["tooling/check-sdlc.ts", "range", "HEAD~1"], {
        cwd: project,
        stdio: "pipe",
      })
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  },
  60_000
)
