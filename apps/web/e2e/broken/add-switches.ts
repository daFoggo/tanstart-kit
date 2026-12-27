import { fileURLToPath } from "node:url"

import type { Plugin } from "vite-plus"

export type Switches = Record<string, [before: string, after: string][]>

const failAt = fileURLToPath(new URL("fail-at.ts", import.meta.url))

export const addSwitches = (app: string, switches: Switches): Plugin => ({
  name: "add-switches",
  enforce: "pre",
  transform(code, id) {
    const file = Object.keys(switches).find((name) => {
      const normalized = id.replace(/\?.*/, "")
      return name.startsWith("packages/")
        ? normalized.endsWith(`/${name}`)
        : normalized.endsWith(`/apps/${app}/${name}`)
    })
    if (!file) return undefined
    let changed = code.replaceAll("\r\n", "\n")
    for (const [before, after] of switches[file] ?? []) {
      if (!changed.includes(before)) {
        throw new Error(`${file} no longer has: ${before}`)
      }
      changed = changed.replace(before, after)
    }
    return `import { failAt } from ${JSON.stringify(failAt)}\n${changed}`
  },
})
