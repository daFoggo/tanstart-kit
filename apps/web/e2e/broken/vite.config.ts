import { defineConfig } from "vite-plus"

import app from "../../vite.config"
import { addSwitches } from "./add-switches"
import type { Switches } from "./add-switches"

const switches: Switches = {
  "src/routes/index.tsx": [
    [
      "  component: Landing,",
      `  beforeLoad: () => failAt("beforeLoad"),
  component: Landing,`,
    ],
    [
      "  loader: async ({ context }) => {",
      `  loader: async ({ context }) => {\n    failAt("loader")`,
    ],
    ["function Landing() {", `function Landing() {\n  failAt("render")`],
  ],
  "src/routes/__root.tsx": [
    [
      "  shellComponent: RootDocument,",
      `  shellComponent: RootDocument,
  component: () => {
    failAt("root")
    return <Outlet />
  },`,
    ],
    ["  HeadContent,\n", "  HeadContent,\n  Outlet,\n"],
    ["  const nonce = useRouter()", `  failAt("shell")\n$&`],
  ],
  "packages/auth/src/session.ts": [
    ["async ({ next }) =>\n", `$&  failAt("middleware") ??\n`],
  ],
}

export default defineConfig((env) => {
  const base = app(env)
  return {
    ...base,
    plugins: [addSwitches("web", switches), base.plugins],
    nitro: { output: { dir: ".output/broken" } },
  }
})
