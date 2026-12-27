import { defineConfig } from "vite-plus"

import app from "../../../../dashboard/vite.config"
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
  "src/features/preferences/server.ts": [
    ["export function readDisplayName() {", `$&\n  failAt("function")`],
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
