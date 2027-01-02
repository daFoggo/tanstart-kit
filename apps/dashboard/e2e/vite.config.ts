import { fileURLToPath } from "node:url"

import { defineConfig } from "vite-plus"
import type { Plugin } from "vite-plus"

import { dashboardConfig } from "../vite.config"

const path = (file: string) => fileURLToPath(new URL(file, import.meta.url))

const probeMenu: Plugin = {
  name: "probe-menu",
  enforce: "pre",
  transform(code, id) {
    if (!id.replace(/\?.*/, "").endsWith("/apps/dashboard/src/lib/menu.ts")) {
      return undefined
    }
    const anchor = "export const menuFor"
    if (!code.includes(anchor)) throw new Error(`menu.ts lost: ${anchor}`)
    return `import { probePages } from ${JSON.stringify(path("probe/menu.ts"))}
${code.replace(anchor, `pages.push(...probePages)\n${anchor}`)}`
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
  plugins: [probeMenu, app.plugins],
  resolve: {
    ...app.resolve,
    alias: [
      { find: /^\.\/routeTree\.gen$/, replacement: path("routeTree.gen.ts") },
    ],
  },
  nitro: { output: { dir: ".output/e2e" } },
})
