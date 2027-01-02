import { execFileSync, execSync } from "node:child_process"
import {
  existsSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

const SITE = "apps/site"
const FILES = [".github/workflows/reset.yml", "apps/web/vercel.json"]

function stop(reason: string): never {
  console.error(`${reason}\nNothing was changed.`)
  process.exit(1)
}

const run = (command: string, ...options: string[]) =>
  execFileSync(command, options, { encoding: "utf8" }).trim()

function checkGit() {
  let top = ""
  let uncommitted = ""
  try {
    top = run("git", "rev-parse", "--show-toplevel")
    uncommitted = run("git", "status", "--porcelain", "--untracked-files=all")
  } catch {
    stop(
      "Git cannot tell whether your work is committed. Run this in a Git repository, or add --force."
    )
  }
  if (realpathSync.native(top) !== realpathSync.native(".")) {
    stop(
      `This folder belongs to the Git repository ${top}, which may not hold its files. Make it a repository of its own, or add --force.`
    )
  }
  if (uncommitted) {
    stop(
      "Some files are not committed. Commit them first, or add --force: what is not committed in the website is then lost."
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

const canMove = (from: string, to: string) => {
  try {
    renameSync(from, to)
    return true
  } catch {
    return false
  }
}

const options = process.argv.slice(2).filter((option) => option !== "--")
const unknown = options.find((option) => option !== "--force")
if (unknown) stop(`There is no option ${unknown}. The only one is --force.`)

// why: Windows deletes no folder that a process works in, https://learn.microsoft.com/windows/win32/api/winbase/nf-winbase-setcurrentdirectory
process.chdir(join(import.meta.dirname, "../.."))

if (!statSync(SITE).isDirectory()) stop(`${SITE} is not a folder.`)
const missing = FILES.find(
  (file) => !statSync(file, { throwIfNoEntry: false })?.isFile()
)
if (missing) {
  stop(`The file ${missing} is not here, so this is not the whole kit.`)
}
const texts = new Map(FILES.map((file) => [file, readFileSync(file, "utf8")]))
const before = readFileSync("package.json", "utf8")
const after = removeScript(before)
try {
  execSync("pnpm --version", { stdio: "ignore" })
} catch {
  stop("pnpm does not run here. Install it first.")
}
if (!options.includes("--force")) checkGit()

// why: a folder cannot move to another disk, where node_modules may be, https://nodejs.org/api/errors.html#common-system-errors
const old = [
  `node_modules/.reset-${process.pid}`,
  `.reset-${process.pid}`,
].find((place) => canMove(SITE, place))
if (!old) {
  stop(
    `A program uses the folder ${SITE}. Stop its server, leave the folder in every terminal, and try again.`
  )
}
try {
  writeFileSync("package.json", after)
  for (const file of FILES) rmSync(file)
} catch (error) {
  renameSync(old, SITE)
  for (const [file, text] of texts) {
    if (!existsSync(file)) writeFileSync(file, text)
  }
  if (readFileSync("package.json", "utf8") !== before) {
    writeFileSync("package.json", before)
  }
  stop(`The website could not be removed: ${String(error)}`)
}

const left: string[] = []
try {
  rmSync(old, { recursive: true, force: true, maxRetries: 5 })
} catch {
  left.push(`Delete the folder ${old} by hand: a program still uses it.`)
}
try {
  execSync("pnpm install --no-frozen-lockfile", { stdio: "inherit" })
} catch {
  left.push("Run again what failed: pnpm install --no-frozen-lockfile")
}
if (left.length > 0) {
  console.error(
    ["\nThe website is removed, but something is left to do.", ...left].join(
      "\n"
    )
  )
  process.exit(1)
}

process.stdout.write(`
The website of the kit is removed: ${[SITE, ...FILES].join(", ")}, their lines in package.json and pnpm-lock.yaml.

Next:
  pnpm check && pnpm knip && pnpm test
  git add -A
  git commit -m "chore: remove the website of the kit" -m "Sdlc-Lane: S"

Then start the apps, as README.md says:
  cp apps/web/.env.example apps/web/.env.local
  pnpm dev
`)
