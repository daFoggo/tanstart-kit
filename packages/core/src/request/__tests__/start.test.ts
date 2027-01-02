import { createMiddleware } from "@tanstack/react-start"
import { expect, test, vi } from "vite-plus/test"

import { securityMiddleware } from "../middleware"
import { createAppStart } from "../start"

vi.mock("../../env.server", () => ({ env: {} }))

const origin = () => "https://app.test"

test("an app starts with security, CSRF, errors and no session", async () => {
  const options = await createAppStart(origin, []).getOptions()
  expect(options.requestMiddleware).toHaveLength(2)
  expect(options.requestMiddleware?.[0]).toBe(securityMiddleware)
  expect(options.functionMiddleware).toHaveLength(1)
  expect(options.serializationAdapters).toHaveLength(1)
  expect(options.serverFns?.fetch).toBeDefined()
})

test("what an app adds runs after them", async () => {
  const added = createMiddleware().server(({ next }) => next())
  const options = await createAppStart(origin, [added]).getOptions()
  expect(options.requestMiddleware?.[2]).toBe(added)
})
