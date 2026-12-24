import babel from "@rolldown/plugin-babel"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig, lazyPlugins } from "vite-plus"

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: lazyPlugins(() => [
    tailwindcss(),
    tanstackStart({
      importProtection: {
        // "**/*.server.*" is Start's default; the other covers features/<name>/server.ts.
        client: { files: ["**/*.server.*", "**/features/*/server.ts"] },
      },
    }),
    nitro(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ]),
  test: { include: ["src/**/*.test.{ts,tsx}"] },
})
