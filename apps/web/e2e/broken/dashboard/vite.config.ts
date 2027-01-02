import { fileURLToPath } from "node:url"

import { defineConfig } from "vite-plus"

import app from "../../../../dashboard/e2e/vite.config"
import { addSwitches } from "../add-switches"
import type { Switches } from "../add-switches"

const mountedDrawer = fileURLToPath(
  new URL("mounted-drawer.tsx", import.meta.url)
)

const switches: Switches = {
  "e2e/pages/_authed.probe-form.tsx": [
    [
      'import { useAppForm } from "@/components/form"',
      `$&\nimport { MountedDrawer } from ${JSON.stringify(mountedDrawer)}`,
    ],
    ["    </Page>", "      <MountedDrawer />\n$&"],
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
