import { execFileSync, spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const read = (command: string, args: string[], input?: string) =>
  execFileSync(command, args, {
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "inherit"],
  }).trim()

const git = (...args: string[]) => read("git", args)
const lines = (text: string) => text.split("\n").filter(Boolean)

export const cpus = (docker: number) => Math.min(4, docker)

const passedFile = () =>
  join(resolve(git("rev-parse", "--git-common-dir")), "rehearsed")

export function rehearsedTrees() {
  try {
    return lines(readFileSync(passedFile(), "utf8"))
  } catch {
    return []
  }
}

export function readWorkflow(workflow: string, lockfile: string) {
  const job = /^ {2}checks:.*\n(?:(?: {3}.*)?\n)+/m.exec(workflow)?.[0] ?? ""
  // shortcut: a step with its own `env` runs here without it; give the job a script when one needs it
  const checks = Array.from(
    job.matchAll(/^ {6}- run: (pnpm (?!install\b).+)$/gm),
    ([, command = ""]) => command
  )
  if (checks.length === 0)
    throw new Error("ci.yml has no job `checks` with `- run: pnpm` steps")
  const version = /^ {2}'@playwright\/test@([\d.]+)':/m.exec(lockfile)?.[1]
  const image =
    /mcr\.microsoft\.com\/playwright:[\w.-]+/.exec(workflow)?.[0] ??
    (version && `mcr.microsoft.com/playwright:v${version}-noble`)
  if (!image)
    throw new Error("No Playwright version in ci.yml or pnpm-lock.yaml")
  return { image, checks }
}

export const dockerfile = (image: string, node: string, pnpm: string) =>
  `FROM node:${node.trim()}-bookworm-slim AS node
FROM ${image}
COPY --from=node /usr/local/bin/node /usr/local/bin/node
RUN npm install --global ${pnpm}
RUN install -d -o 1001 /store /work /home/rehearse
ENV HOME=/home/rehearse CI=1
USER 1001
`

const needsServices = /\/(keycloak|redis)[^/]*\.spec\.ts$/

export function browserRuns(specs: string[]) {
  const left = specs.filter((path) => needsServices.test(path))
  const apps = new Map<string, string[]>()
  for (const path of specs.filter((spec) => !left.includes(spec))) {
    const [, app = "", file = ""] = /^(apps\/[^/]+)\/(.+)$/.exec(path) ?? []
    apps.set(app, [...(apps.get(app) ?? []), file])
  }
  // why: in a container Playwright counts the processors of the whole machine, and a browser for every second one fills the memory of Docker, https://playwright.dev/docs/test-parallel#limit-workers
  const runs = Array.from(
    apps,
    ([app, files]) =>
      `pnpm --filter ./${app} exec playwright test --workers=3 --repeat-each=3 ${files.join(" ")}`
  )
  return { runs, left }
}

type List = (app: string, env: Record<string, string>) => string[]

// why: a config runs either the Redis file or all the others, so each set is asked for, https://playwright.dev/docs/api/class-testconfig#test-config-test-match
const suites: Record<string, string>[] = [
  { E2E_KEYCLOAK: "1" },
  { E2E_REDIS: "1" },
]

export function specsToRun(specs: string[], named: string[], list: List) {
  const apps = [...new Set(specs.map((path) => path.split("/e2e/")[0] ?? ""))]
  const affected = apps.flatMap((app) =>
    suites.flatMap((env) => list(app, env).map((file) => `${app}/e2e/${file}`))
  )
  return [...new Set([...named, ...affected])]
}

// why: Playwright writes the project before the file only when the config has projects, https://playwright.dev/docs/test-projects
export const filesIn = (listing: string) =>
  Array.from(
    listing.matchAll(/^ +(?:\[[^\]]+\] › )?(\S+\.spec\.ts):/gm),
    ([, file = ""]) => file
  )

const listChanged =
  (base: string): List =>
  (app, env) =>
    filesIn(
      execFileSync(
        "node",
        `node_modules/@playwright/test/cli.js test --only-changed=${base} --list --pass-with-no-tests`.split(
          " "
        ),
        { cwd: app, encoding: "utf8", env: { ...process.env, ...env } }
      )
    )

const checkout = `cd /work
git config --global safe.directory '*'
git config --global uploadpack.allowAnySHA1InWant true
git init -q
git fetch -q file:///repo "$HEAD" "$BASE" && git checkout -q "$HEAD" || exit 1
git update-ref refs/remotes/origin/main "$BASE"
`

export const steps = (commands: string[]) => `failed=0
log=$(mktemp)
step() {
  started=$SECONDS
  if eval "$1" </dev/null >"$log" 2>&1; then echo "ok      $((SECONDS - started)) s  $1"
  else failed=1; echo "FAILED  $((SECONDS - started)) s  $1"; grep -avE '^ +(✓|ok) ' "$log" | tail -n 150; fi
}
${commands.map((command) => `step '${command}'`).join("\n")}
exit $failed
`

const mergeBase = () => {
  try {
    return git("merge-base", "origin/main", "HEAD")
  } catch {
    return git("rev-parse", "HEAD")
  }
}

if (import.meta.main) {
  const specs = git("ls-files", "-z", "apps/*/e2e/*.spec.ts")
    .split("\0")
    .filter(Boolean)
  const named = process.argv.slice(2).flatMap((name) => {
    const found = specs.filter((path) => path.includes(name))
    if (found.length === 0) throw new Error(`No e2e file is named like ${name}`)
    return found
  })
  const docker = spawnSync("docker", ["info", "--format", "{{.NCPU}}"], {
    encoding: "utf8",
  })
  if (docker.status !== 0) {
    console.error(
      "Docker does not answer. Install or start it, then run this again."
    )
    process.exit(1)
  }
  const head = git("rev-parse", "HEAD")
  const base = mergeBase()
  const show = (file: string) => git("show", `${head}:${file}`)
  const workflow = readWorkflow(
    show(".github/workflows/ci.yml"),
    show("pnpm-lock.yaml")
  )
  const { name, packageManager } = JSON.parse(show("package.json"))
  if (git("status", "--porcelain") !== "")
    console.error("What is not committed is not rehearsed.")
  execFileSync("node", ["tooling/check-sdlc.ts", "range", base], {
    stdio: "inherit",
  })
  const { runs, left } = browserRuns(
    specsToRun(specs, named, listChanged(base))
  )

  const image = read(
    "docker",
    ["build", "--quiet", "-"],
    dockerfile(workflow.image, show(".nvmrc"), packageManager)
  )
  const { status } = spawnSync(
    "docker",
    [
      "run",
      "--volume",
      `${resolve(git("rev-parse", "--git-common-dir"))}:/repo:ro`,
      ...`--rm --interactive --init --ipc=host --cpus ${cpus(Number(docker.stdout))} --volume ${name}-rehearse-store:/store --env HEAD=${head} --env BASE=${base} ${image} bash -s`.split(
        " "
      ),
    ],
    {
      input: `${checkout}${steps([
        "pnpm install --frozen-lockfile --store-dir /store",
        ...workflow.checks,
        ...runs,
      ])}`,
      stdio: ["pipe", "inherit", "inherit"],
    }
  )
  process.stdout.write(
    `Left to CI: the images, the whole browser suite and what needs Keycloak or Redis${left.length > 0 ? ` (${left.join(", ")})` : ""}.\n`
  )
  if (status === 0) {
    const trees = [
      ...rehearsedTrees().slice(-50),
      git("rev-parse", `${head}^{tree}`),
    ]
    writeFileSync(passedFile(), `${trees.join("\n")}\n`)
  }
  process.exitCode = status ?? 1
}
