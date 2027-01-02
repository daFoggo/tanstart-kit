import { paraglideVitePlugin } from "@inlang/paraglide-js"
import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import { securityHeaders } from "@workspace/core/request/security-headers"
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, lazyPlugins, loadEnv } from "vite-plus"

const DASHBOARD_ANSWER_MS = 60_000

export default defineConfig(({ mode }) => {
  const { DASHBOARD_ORIGIN } = loadEnv(mode, import.meta.dirname, "DASHBOARD_")
  const dashboard = DASHBOARD_ORIGIN && new URL(DASHBOARD_ORIGIN).origin
  return {
    define: { HAS_DASHBOARD: Boolean(dashboard) },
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
          client: {
            files: ["**/*.server.*", "**/features/*/server.ts"],
          },
          include: ["**/src/**"],
        },
      }),
      nitro({
        errorHandler: "./src/error-handler.ts",
        plugins: ["./src/connections.ts"],
        compressPublicAssets: { gzip: true, brotli: true },
        devProxy: {
          ...(dashboard && {
            "/dashboard/**": { target: dashboard, ws: true },
          }),
        },
        routeRules: {
          ...(dashboard && {
            "/dashboard": {
              proxy: {
                to: `${dashboard}/dashboard/`,
                timeout: DASHBOARD_ANSWER_MS,
              },
            },
            "/dashboard/**": {
              proxy: {
                to: `${dashboard}/dashboard/**`,
                timeout: DASHBOARD_ANSWER_MS,
              },
            },
          }),
          "/**": {
            headers: securityHeaders,
          },
        },
      }),
      viteReact(),
      babel({ presets: [reactCompilerPreset()] }),
    ]),
    test: { include: ["src/**/*.test.{ts,tsx}"] },
  }
})
