import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"

import type { Plugin } from "vite-plus"

import type { Source } from "./src/features/examples/types"
import { colorCode, toExport } from "./guides"

const root = join(import.meta.dirname, "src")

const LIST = "virtual:examples"
const ONE = "virtual:example/"

const form = ["components/form.ts", "components/form-error.tsx"]
const pages = ["lib/pages.ts", "components/table-pages.tsx"]
const guard = "routes/examples/_authed.tsx"

const shown = {
  account: {
    feature: "account",
    others: [
      "routes/examples/_authed/account.tsx",
      guard,
      "components/role-badges.tsx",
    ],
  },
  preferences: {
    feature: "preferences",
    others: ["routes/examples/_authed/preferences.tsx", ...form],
  },
  projects: {
    feature: "projects",
    others: [
      "routes/examples/_authed/projects.tsx",
      ...pages,
      "lib/format-date.ts",
      ...form,
    ],
  },
  users: {
    feature: "users",
    others: [
      "routes/examples/_authed/users.tsx",
      ...pages,
      "components/role-badges.tsx",
    ],
  },
  "sign-in": {
    feature: "auth",
    others: ["routes/examples/sign-in.tsx", guard, ...form],
  },
  errors: {
    feature: "errors",
    others: [
      "routes/examples/_authed/errors.index.tsx",
      "routes/examples/_authed/errors.$fault.tsx",
      "components/default-error.tsx",
      "components/default-not-found.tsx",
      ...form,
    ],
  },
}

const layers = ["schemas.ts", "server.ts", "functions.ts", "queries.ts"]
const isShown = (name: string): name is keyof typeof shown =>
  Object.hasOwn(shown, name)

export function filesOf(name: string) {
  if (!isShown(name)) throw new Error(`There is no example ${name}`)
  const { feature, others } = shown[name]
  const folder = `features/${feature}`
  const components = readdirSync(join(root, folder, "components")).toSorted()
  return [
    ...layers.map((file) => `${folder}/${file}`),
    ...components.map((file) => `${folder}/components/${file}`),
    ...others,
  ]
}

const read = (file: string) =>
  readFileSync(join(root, file), "utf8").replaceAll("\r\n", "\n").trimEnd()

async function toSource(file: string): Promise<Source> {
  const text = read(file)
  return {
    path: `apps/site/src/${file}`,
    text,
    lines: await colorCode(text, file.split(".").at(-1)),
  }
}

export const examples = (): Plugin => ({
  name: "examples",
  resolveId: (id) =>
    id === LIST || id.startsWith(ONE) ? `\0${id}` : undefined,
  async load(id) {
    if (id === `\0${LIST}`) {
      const files = Object.keys(shown).map(
        (name) => `"${name}": () => import("${ONE}${name}")`
      )
      return `export const files = { ${files.join(", ")} }`
    }
    if (!id.startsWith(`\0${ONE}`)) return undefined
    const files = filesOf(id.slice(ONE.length + 1))
    for (const file of files) this.addWatchFile(join(root, file))
    return toExport("sources", await Promise.all(files.map(toSource)))
  },
})
