import { execFileSync, execSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

const SITE = "apps/site"
const WORKFLOW = ".github/workflows/reset.yml"

function stop(reason: string): never {
  console.error(`${reason}\nNothing was changed.`)
  process.exit(1)
}

function findUncommitted() {
  try {
    return execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" })
  } catch {
    return stop(
      "Git cannot tell whether your work is committed. Run this in a Git repository, or add --force."
    )
  }
}

function removeScript(text: string) {
  const rest = text.replace(/^ *"reset-project": .*\r?\n/m, "")
  try {
    if (rest !== text && JSON.parse(rest)) return rest
  } catch {}
  return stop(
    'package.json needs a line for "reset-project" that is not the last of its scripts.'
  )
}

const options = process.argv.slice(2)
const unknown = options.find((option) => option !== "--force")
if (unknown) stop(`There is no option ${unknown}. The only one is --force.`)

// why: Windows deletes no folder that a process works in, https://learn.microsoft.com/windows/win32/api/winbase/nf-winbase-setcurrentdirectory
process.chdir(join(import.meta.dirname, "../.."))

const missing = [SITE, WORKFLOW].find((path) => !existsSync(path))
if (missing) stop(`${missing} is not here, so this is not the whole kit.`)
const manifest = removeScript(readFileSync("package.json", "utf8"))
if (!options.includes("--force") && findUncommitted()) {
  stop(
    "Some files are not committed. Commit them first, or add --force: what is not committed in the website is then lost."
  )
}

const old = `node_modules/.reset-${process.pid}`
mkdirSync("node_modules", { recursive: true })
try {
  renameSync(SITE, old)
} catch {
  stop(
    `A program uses the folder ${SITE}. Stop its server, leave the folder in every terminal, and try again.`
  )
}
rmSync(WORKFLOW)
writeFileSync("package.json", manifest)
rmSync(old, { recursive: true, force: true, maxRetries: 5 })

try {
  execSync("pnpm install --no-frozen-lockfile", { stdio: "inherit" })
} catch {
  console.error(
    "The website is removed, but pnpm install failed. Run it again: pnpm install --no-frozen-lockfile"
  )
  process.exit(1)
}

process.stdout.write(`
The website of the kit is removed: ${SITE}, ${WORKFLOW}, their lines in package.json and pnpm-lock.yaml.

Next:
  pnpm check && pnpm knip && pnpm test
  git add -A
  git commit -m "chore: remove the website of the kit" -m "Sdlc-Lane: S"

Then start the apps, as README.md says:
  cp apps/web/.env.example apps/web/.env.local
  pnpm dev
`)
