import { fileURLToPath } from "node:url"

import { defineConfig } from "vite-plus"
import type { Plugin } from "vite-plus"

import { dashboardConfig } from "../vite.config"

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url))

const addTo = (code: string, anchor: string, added: string) => {
  if (!code.includes(anchor)) throw new Error(`no longer there: ${anchor}`)
  return code.replace(anchor, `${added}\n${anchor}`)
}

const testPages: Plugin = {
  name: "test-pages",
  enforce: "pre",
  transform(code, id) {
    const file = id.replace(/\?.*/, "")
    if (file.endsWith("/apps/dashboard/src/lib/menu.ts")) {
      const menu = JSON.stringify(path("probe/menu.ts"))
      return `import { probePages } from ${menu}
${addTo(code, "export const menuFor", "pages.push(...probePages)")}`
    }
    if (id.endsWith("/apps/dashboard/src/styles.css?url")) return undefined
    if (file.endsWith("/apps/dashboard/src/styles.css")) {
      return addTo(code, '@source "./";', '@source "../e2e";')
    }
    return undefined
  },
}

const app = dashboardConfig({
  generatedRouteTree: "../e2e/routeTree.gen.ts",
  virtualRouteConfig: {
    type: "root",
    file: "__root.tsx",
    children: [
      { type: "physical", directory: ".", pathPrefix: "" },
      { type: "physical", directory: "../../e2e/pages", pathPrefix: "" },
    ],
  },
})

export default defineConfig({
  ...app,
  plugins: [testPages, app.plugins],
  resolve: {
    ...app.resolve,
    alias: [
      { find: /^\.\/routeTree\.gen$/, replacement: path("routeTree.gen.ts") },
    ],
  },
  nitro: { output: { dir: ".output/e2e" } },
})
