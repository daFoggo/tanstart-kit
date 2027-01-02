import { execSync } from "node:child_process"
import { cpSync, rmSync } from "node:fs"
import { join } from "node:path"

const site = import.meta.dirname
const output = ".vercel/output"
const target = join(site, "../web", output)

execSync("pnpm run build", {
  cwd: site,
  env: { ...process.env, NITRO_PRESET: "vercel" },
  stdio: "inherit",
})
rmSync(target, { recursive: true, force: true })
cpSync(join(site, output), target, { recursive: true, verbatimSymlinks: true })
