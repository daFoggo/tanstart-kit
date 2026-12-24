import { afterEach, expect, test, vi } from "vite-plus/test"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

test.each([
  ["My app", "My app"],
  ["", "TanStack Start Starter"],
])("VITE_APP_TITLE=%j gives the title %j", async (value, title) => {
  vi.stubEnv("VITE_APP_TITLE", value)
  const { env } = await import("../env")
  expect(env.VITE_APP_TITLE).toBe(title)
})
