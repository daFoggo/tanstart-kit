import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join, resolve } from "node:path"

const plugin = "sdlc@ai-native-sdlc"

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return {}
  }
}

function comparable(path) {
  const full = resolve(path)
  return process.platform === "win32" ? full.toLowerCase() : full
}

function mainCheckout(project) {
  try {
    const gitDir = execFileSync(
      "git",
      ["rev-parse", "--path-format=absolute", "--git-common-dir"],
      { cwd: project, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    )
    return dirname(gitDir.trim())
  } catch {
    return project
  }
}

function isReadyInClaude(project) {
  const [local, shared] = ["settings.local.json", "settings.json"].map(
    (file) => readJson(join(project, ".claude", file)).enabledPlugins?.[plugin]
  )
  if ((local ?? shared) === false) return false

  const root =
    process.env.CLAUDE_CODE_PLUGIN_CACHE_DIR ??
    join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "plugins")
  const installs =
    readJson(join(root, "installed_plugins.json")).plugins?.[plugin] ?? []
  const here = [project, mainCheckout(project)].map(comparable)

  return installs.some(
    ({ scope, projectPath }) =>
      scope === "user" ||
      (projectPath && here.includes(comparable(projectPath)))
  )
}

function repositoryRoot(folder) {
  const parent = dirname(folder)
  if (existsSync(join(folder, ".git")) || parent === folder) return folder
  return existsSync(join(folder, ".agents")) ? folder : repositoryRoot(parent)
}

function isReadyInAntigravity(projects) {
  const config = join(homedir(), ".gemini", "config")
  if (readJson(join(config, "config.json")).plugins?.sdlc?.enabled === false)
    return false
  return [
    join(config, "plugins", "sdlc"),
    ...projects.map((project) =>
      join(repositoryRoot(project), ".agents", "plugins", "sdlc")
    ),
  ].some((folder) => existsSync(join(folder, "hooks.json")))
}

const input = JSON.parse(readFileSync(0, "utf8"))

if (process.argv[2] === "antigravity") {
  const ready = isReadyInAntigravity(input.workspacePaths ?? [])
  const reason = [
    "This repository requires the sdlc plugin, and it is not installed or is turned off.",
    "Do not edit files another way. Ask the user to run this command at the repository root, then start a new conversation:",
    "git clone https://github.com/daFoggo/ai-native-sdlc .agents/plugins/sdlc",
  ].join("\n")
  console.log(
    JSON.stringify(ready ? { decision: "ask" } : { decision: "deny", reason })
  )
} else if (!isReadyInClaude(process.env.CLAUDE_PROJECT_DIR ?? input.cwd)) {
  const message = [
    "This repository requires the sdlc plugin, and it is not installed or is turned off for this clone.",
    "Do not edit files another way. Ask the user to run these commands in this folder, then /reload-plugins:",
    "claude plugin marketplace add daFoggo/ai-native-sdlc",
    `claude plugin install ${plugin} --scope project`,
    "If .claude/settings.json or .claude/settings.local.json sets the plugin to false, set it back to true.",
  ].join("\n")

  const output =
    input.hook_event_name === "SessionStart"
      ? { additionalContext: message }
      : { permissionDecision: "deny", permissionDecisionReason: message }

  console.log(
    JSON.stringify({
      systemMessage: message,
      hookSpecificOutput: { hookEventName: input.hook_event_name, ...output },
    })
  )
}
