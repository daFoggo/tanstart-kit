import { afterEach, expect, test, vi } from "vite-plus/test"
import type * as VitePlus from "vite-plus"

const loadEnv = vi.hoisted(() =>
  vi.fn<() => Record<string, string>>(() => ({}))
)
const nitro = vi.hoisted(() => vi.fn<(options: unknown) => object>(() => ({})))

vi.mock("vite-plus", async (importOriginal) => {
  const original = await importOriginal<typeof VitePlus>()
  return { ...original, loadEnv }
})
vi.mock("nitro/vite", () => ({ nitro }))

vi.setConfig({ testTimeout: 30_000 })

afterEach(() => {
  loadEnv.mockReturnValue({})
  nitro.mockClear()
  vi.resetModules()
})

async function buildConfig() {
  const { default: config } = await import("../../vite.config")
  if (typeof config !== "function") {
    throw new Error("Expected vite config to be a function")
  }
  const resolved = config({
    command: "build",
    mode: "production",
  })
  if (resolved.plugins) {
    const list = resolved.plugins.flat()
    for (const plugin of list) {
      if (typeof plugin === "function") plugin()
    }
  }
  return { resolved, nitroOptions: nitro.mock.calls[0]?.[0] }
}

test("without DASHBOARD_ORIGIN, has no forwarding rule and no dashboard link", async () => {
  loadEnv.mockReturnValue({})
  const { resolved, nitroOptions } = await buildConfig()
  expect(resolved.define).toMatchObject({ HAS_DASHBOARD: false })
  expect(nitroOptions).toHaveProperty("devProxy", {})
  expect(nitroOptions).not.toHaveProperty(["routeRules", "/dashboard"])
  expect(nitroOptions).not.toHaveProperty(["routeRules", "/dashboard/**"])
})

test("with DASHBOARD_ORIGIN, forwards /dashboard and enables the link", async () => {
  loadEnv.mockReturnValue({ DASHBOARD_ORIGIN: "http://localhost:3001" })
  const { resolved, nitroOptions } = await buildConfig()
  expect(resolved.define).toMatchObject({ HAS_DASHBOARD: true })
  expect(nitroOptions).toMatchObject({
    devProxy: {
      "/dashboard/**": { target: "http://localhost:3001", ws: true },
    },
    routeRules: {
      "/dashboard": { proxy: { to: "http://localhost:3001/dashboard/" } },
      "/dashboard/**": {
        proxy: { to: "http://localhost:3001/dashboard/**" },
      },
    },
  })
})
