import { globSync } from "node:fs"

import { expect, test } from "vite-plus/test"

import config from "../../.claude/sdlc.json" with { type: "json" }

const { riskyPaths } = config

test.each(riskyPaths)("the risky path %s still names a file", (pattern) => {
  expect(globSync(pattern).length).toBeGreaterThan(0)
})

test.each([
  "packages/auth/src/session.ts",
  "packages/auth/src/web-sessions.server.ts",
  "packages/core/src/request/middleware.ts",
  "apps/web/src/server.ts",
  "apps/web/src/routes/login.tsx",
  "apps/web/src/routes/api/session.ts",
  "apps/web/src/features/auth/server.ts",
  "apps/dashboard/src/server.ts",
  "apps/dashboard/src/routes/api/browser-errors.ts",
  "apps/dashboard/src/routes/login.tsx",
  "apps/dashboard/src/routes/_authed.tsx",
  "apps/dashboard/src/features/auth/queries.ts",
])("%s is a risky path", (file) => {
  const files = riskyPaths.flatMap((pattern) => globSync(pattern))
  expect(files.map((path) => path.replaceAll("\\", "/"))).toContain(file)
})
