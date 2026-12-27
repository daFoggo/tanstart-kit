import { execFileSync, execSync } from "node:child_process"
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

import { afterEach, beforeEach, expect, test } from "vite-plus/test"

const hook = resolve(".claude/hooks/require-sdlc.mjs")
const plugin = "sdlc@ai-native-sdlc"

let project: string
let plugins: string

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "sdlc-project-"))
  plugins = mkdtempSync(join(tmpdir(), "sdlc-plugins-"))
})

afterEach(() => {
  rmSync(project, { recursive: true, force: true })
  rmSync(plugins, { recursive: true, force: true })
})

function install(record: { scope: string; projectPath?: string }) {
  writeFileSync(
    join(plugins, "installed_plugins.json"),
    JSON.stringify({ version: 2, plugins: { [plugin]: [record] } })
  )
}

function run(event: string, cwd = project) {
  return execFileSync("node", [hook], {
    encoding: "utf8",
    input: JSON.stringify({ hook_event_name: event, cwd }),
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: cwd,
      CLAUDE_CODE_PLUGIN_CACHE_DIR: plugins,
    },
  })
}

test("blocks edits and names the install command without the plugin", () => {
  const output = run("PreToolUse")

  expect(output).toContain('"permissionDecision":"deny"')
  expect(output).toContain(`claude plugin install ${plugin} --scope user`)
})

test("tells the agent at session start without the plugin", () => {
  expect(run("SessionStart")).toContain('"additionalContext"')
})

test("allows edits when the plugin is installed for this clone", () => {
  install({ scope: "project", projectPath: project })

  expect(run("PreToolUse")).toBe("")
})

test("allows edits when the plugin is installed for the user", () => {
  install({ scope: "user" })

  expect(run("PreToolUse")).toBe("")
})

test("blocks edits when only another clone has the plugin", () => {
  install({ scope: "project", projectPath: plugins })

  expect(run("PreToolUse")).toContain('"deny"')
})

function setEnabled(file: string, enabled: boolean) {
  mkdirSync(join(project, ".claude"), { recursive: true })
  writeFileSync(
    join(project, ".claude", file),
    JSON.stringify({ enabledPlugins: { [plugin]: enabled } })
  )
}

test.each(["settings.json", "settings.local.json"])(
  "blocks edits when %s turns the plugin off",
  (file) => {
    install({ scope: "user" })
    setEnabled(file, false)

    expect(run("PreToolUse")).toContain('"deny"')
  }
)

test("local settings win over project settings", () => {
  install({ scope: "user" })
  setEnabled("settings.json", false)
  setEnabled("settings.local.json", true)

  expect(run("PreToolUse")).toBe("")
})

test("a worktree counts as the clone it belongs to", () => {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd: project, stdio: "ignore" })
  git("init")
  git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@example.com",
    "commit",
    "--allow-empty",
    "--no-verify",
    "-m",
    "first"
  )
  const worktree = join(plugins, "worktree")
  git("worktree", "add", worktree)
  install({ scope: "project", projectPath: project })

  expect(run("PreToolUse", worktree)).toBe("")
})

const antigravity = readFileSync(".agents/hooks.json", "utf8")
const command = /"command": "([^"]+)"/.exec(antigravity)?.[1] ?? ""

function runAntigravity(workspace = project) {
  return execSync(command, {
    cwd: ".agents",
    encoding: "utf8",
    input: JSON.stringify({ workspacePaths: [workspace] }),
    env: { ...process.env, HOME: plugins, USERPROFILE: plugins },
  })
}

function installAntigravity(home: string) {
  mkdirSync(join(home, "plugins/sdlc"), { recursive: true })
  writeFileSync(join(home, "plugins/sdlc/hooks.json"), "{}")
}

test("Antigravity is refused without the plugin", () => {
  const output = runAntigravity()

  expect(output).toContain('"decision":"deny"')
  expect(output).toContain("agy plugin install")
})

test("Antigravity may edit with the plugin in the workspace", () => {
  installAntigravity(join(project, ".agents"))

  expect(runAntigravity()).toContain('"decision":"ask"')
})

test("Antigravity is refused when its plugin is turned off", () => {
  const config = join(plugins, ".gemini/config")
  installAntigravity(config)
  expect(runAntigravity()).toContain('"decision":"ask"')

  writeFileSync(
    join(config, "config.json"),
    JSON.stringify({ plugins: { sdlc: { enabled: false } } })
  )

  expect(runAntigravity()).toContain('"decision":"deny"')
})

test("Antigravity may edit from a subfolder of the workspace", () => {
  installAntigravity(join(project, ".agents"))
  mkdirSync(join(project, ".git"))
  mkdirSync(join(project, "apps/web"), { recursive: true })

  expect(runAntigravity(join(project, "apps/web"))).toContain(
    '"decision":"ask"'
  )
})

test("Antigravity's hook covers every tool that edits a file", () => {
  for (const tool of [
    "edit_file",
    "write_file",
    "replace_file_content",
    "multi_replace_file_content",
    "write_to_file",
  ])
    expect(antigravity).toMatch(new RegExp(`["|]${tool}["|]`))
})
