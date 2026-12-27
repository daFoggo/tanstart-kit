import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { keycloakify } from "keycloakify/vite-plugin"
import { defineConfig } from "vite"

if (process.platform === "win32") {
  // why: Keycloakify runs `npx vite`, and cmd.exe looks for pnpm's vite.cmd in the wrong folder, https://docs.npmjs.com/cli/v11/using-npm/config#script-shell
  process.env.npm_config_script_shell = "powershell.exe"
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    react(),
    tailwindcss(),
    keycloakify({
      themeName: "tanstart",
      accountThemeImplementation: "none",
      keycloakVersionTargets: {
        "22-to-25": false,
        "all-other-versions": "tanstart-theme.jar",
      },
    }),
  ],
})
