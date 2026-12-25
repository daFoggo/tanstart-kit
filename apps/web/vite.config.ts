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
      // why: by default dev and build write different files to one folder, so a build breaks a running dev server
      outputStructure: "virtual-modules",
    }),
    tailwindcss(),
    tanstackStart({
      importProtection: {
        // why: setting this replaces Start's default, "**/*.server.*"
        client: { files: ["**/*.server.*", "**/features/*/server.ts"] },
      },
    }),
    nitro({
      // why: static files never reach our middleware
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
