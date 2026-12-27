import { globSync } from "node:fs"
import { matchesGlob } from "node:path"

import { expect, test } from "vite-plus/test"

import config from "../../.claude/sdlc.json" with { type: "json" }

const { protect, riskyPaths } = config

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
  "apps/dashboard/src/features/users/functions.ts",
])("%s is a risky path", (file) => {
  const files = riskyPaths.flatMap((pattern) => globSync(pattern))
  expect(files.map((path) => path.replaceAll("\\", "/"))).toContain(file)
})

test.each([
  "src/server.ts",
  "src/routes/login.tsx",
  "src/features/orders/functions.ts",
])("%s of a third app is risky too", (file) => {
  expect(
    riskyPaths.some((glob) => matchesGlob(`apps/a-third-app/${file}`, glob))
  ).toBe(true)
})

const lockfile = protect.find(({ glob }) => glob === "pnpm-lock.yaml")

test.each([
  ["pnpm add zod --filter web", true],
  ["pnpm --filter web add zod", true],
  ["cd apps/web && pnpm remove zod", true],
  ["pnpm install", true],
  ["pnpm dedupe", true],
  ["CI=1 pnpm install", true],
  ["corepack pnpm install", true],
  ["sed -i s/a/b/ pnpm-lock.yaml", false],
  ["sed -i 's/pnpm add/x/' pnpm-lock.yaml", false],
  ["echo pnpm install > pnpm-lock.yaml", false],
  ["pnpm exec install-x", false],
  ["X=pnpm install-x", false],
])('may "%s" write the lockfile: %s', (command, expected) => {
  expect(new RegExp(lockfile?.via ?? "^$").test(command)).toBe(expected)
})
