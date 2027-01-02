import { defineConfig } from "vite-plus"

import app from "../../../../dashboard/e2e/vite.config"
import { addSwitches } from "../add-switches"
import type { Switches } from "../add-switches"

const switches: Switches = {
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
  "e2e/probe/server.ts": [
    ["export function readDraft() {", `$&\n  failAt("function")`],
  ],
  "packages/auth/src/session.ts": [
    ["async ({ next }) =>\n", `$&  failAt("middleware") ??\n`],
  ],
}

export default defineConfig({
  ...app,
  plugins: [addSwitches("dashboard", switches), app.plugins],
  nitro: { output: { dir: ".output/broken" } },
})
