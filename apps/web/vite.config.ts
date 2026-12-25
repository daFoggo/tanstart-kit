import { paraglideVitePlugin } from "@inlang/paraglide-js"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, lazyPlugins } from "vite-plus"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [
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
      },
    }),
    nitro({
      routeRules: {
        "/**": {
          headers: {
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
            "Strict-Transport-Security": "max-age=31536000",
          },
        },
      },
    }),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ]),
  test: { include: ["src/**/*.test.{ts,tsx}"] },
})
