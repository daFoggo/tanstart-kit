import { paraglideVitePlugin } from "@inlang/paraglide-js"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import { securityHeaders } from "@workspace/core/request/security-headers"
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, lazyPlugins } from "vite-plus"

import { examples } from "./examples"
import { guides } from "./guides"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [
    guides(),
    examples(),
    paraglideVitePlugin({
      project: "./project.inlang",
      // why: dev and build default to different layouts in one folder, so a build breaks a running dev server, https://paraglidejs.com/compiler-options#outputstructure
      outputStructure: "virtual-modules",
    }),
    tailwindcss(),
    tanstackStart({
      importProtection: {
        // why: this replaces the default "**/*.server.*", https://tanstack.com/start/latest/docs/framework/react/guide/import-protection
        client: { files: ["**/*.server.*", "**/features/*/server.ts"] },
        include: ["**/src/**"],
      },
    }),
    nitro({
      errorHandler: "./src/error-handler.ts",
      routeRules: { "/**": { headers: securityHeaders } },
    }),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ]),
  test: { include: ["{src,__tests__}/**/*.test.ts"] },
})
