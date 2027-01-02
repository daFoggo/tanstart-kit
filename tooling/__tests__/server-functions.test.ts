import { globSync, readFileSync } from "node:fs"

import { Visitor, parseSync } from "vite-plus"
import type { ESTree } from "vite-plus"
import { expect, test } from "vite-plus/test"

const open: Record<string, Record<string, string>> = {
  "apps/dashboard/src/features/preferences/functions.ts": {
    getDisplayName: "answers a guest with no name",
  },
  "apps/dashboard/src/features/sidebar/functions.ts": {
    getSidebarOpen: "reads a setting of this browser",
  },
  "apps/web/src/features/auth/functions.ts": {
    getSignInOptions: "the sign-in page needs it",
    signIn: "the sign-in itself",
  },
  "packages/auth/src/functions.ts": {
    getCurrentUser: "tells a guest that nobody is signed in",
    getSignedInUser: "sends a guest to the sign-in by itself",
    signOut: "must work after the session has ended",
  },
  "packages/core/src/theme/functions.ts": {
    getTheme: "reads a setting of this browser",
    saveTheme: "writes a setting of this browser",
  },
}

const guards = new Set(["requireUser", "requireSession"])

function isGuard(item: ESTree.Node | null) {
  if (item?.type === "Identifier") return guards.has(item.name)
  return (
    item?.type === "CallExpression" &&
    item.callee.type === "Identifier" &&
    item.callee.name === "requireRole"
  )
}

function functionsIn(source: string, file = "a.ts") {
  const { program, errors } = parseSync(file, source)
  expect(errors).toEqual([])

  const names = new Set(["createServerFn"])
  const read = new Set<number>()
  const uses: number[] = []
  const functions: { name: string; isGuarded: boolean }[] = []

  new Visitor({
    ImportSpecifier({ imported, local }) {
      if (imported.type !== "Identifier") return
      if (imported.name !== "createServerFn") return
      names.add(local.name)
      read.add(imported.start).add(local.start)
    },
  }).visit(program)
  new Visitor({
    VariableDeclarator({ id, init }) {
      let isGuarded = false
      let node = init
      while (node?.type === "CallExpression") {
        const { callee, arguments: given } = node
        if (callee.type === "Identifier") {
          if (names.has(callee.name) && id.type === "Identifier") {
            read.add(callee.start)
            functions.push({ name: id.name, isGuarded })
          }
          return
        }
        if (callee.type !== "MemberExpression") return
        const [list] = given
        if (
          callee.property.type === "Identifier" &&
          callee.property.name === "middleware" &&
          list?.type === "ArrayExpression"
        ) {
          isGuarded ||= list.elements.some(isGuard)
        }
        node = callee.object
      }
    },
    Identifier({ name, start }) {
      if (names.has(name)) uses.push(start)
    },
  }).visit(program)

  const unread = uses
    .filter((start) => !read.has(start))
    .map((start) => {
      const line = source.slice(0, start).split("\n").length
      return `line ${line}: write it as \`export const name = createServerFn(…)\``
    })
  return { functions, unread }
}

const files = globSync("{apps,packages}/*/src/**/*.{ts,tsx}", {
  exclude: ["**/__tests__/**"],
}).map((file) => ({
  path: file.replaceAll("\\", "/"),
  found: functionsIn(readFileSync(file, "utf8"), file),
}))

test("every server function has a guard, or a reason above to be open", () => {
  const unguarded = files.flatMap(({ path, found }) =>
    found.functions
      .filter(({ isGuarded }) => !isGuarded)
      .map(({ name }) => `${path} ${name}`)
  )
  expect(unguarded.toSorted()).toEqual(
    Object.entries(open)
      .flatMap(([path, names]) =>
        Object.keys(names).map((name) => `${path} ${name}`)
      )
      .toSorted()
  )
})

test("every use of createServerFn can be read", () => {
  expect(
    files.flatMap(({ path, found }) =>
      found.unread.map((text) => `${path} ${text}`)
    )
  ).toEqual([])
})

test("a guard counts only on the function that has it", () => {
  const source = `
import { createServerFn, createServerFn as make } from "@tanstack/react-start"
export const a = createServerFn({ method: "GET" }).handler(() => read())
export const b = createServerFn({ method: "GET" })
  .middleware([requireRole("admin")])
  .handler(() => read())
export const c = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(() => requireUser)
export const d = createServerFn<"POST", { id: number }>({ method: "POST" })
  .handler(() => read())
export const e = createServerFn({ method: "GET" })
  // .middleware([requireUser])
  .handler(() => read())
export const f = make().middleware([log, requireUser]).handler(() => read())
export const g = make().handler(() => read())
`
  expect(functionsIn(source)).toEqual({
    functions: [
      { name: "a", isGuarded: false },
      { name: "b", isGuarded: true },
      { name: "c", isGuarded: false },
      { name: "d", isGuarded: false },
      { name: "e", isGuarded: false },
      { name: "f", isGuarded: true },
      { name: "g", isGuarded: false },
    ],
    unread: [],
  })
})

test.each([
  "const fn = createServerFn",
  "export default createServerFn().handler(() => read())",
  "export const all = { a: createServerFn().handler(() => read()) }",
  "export const a = start.createServerFn().handler(() => read())",
  'export { createServerFn } from "@tanstack/react-start"',
])("names a use that it cannot read: %s", (source) => {
  const { functions, unread } = functionsIn(source)
  expect(functions).toEqual([])
  expect(unread[0]).toContain("line 1: write it as")
})

const writes: Record<string, string> = {
  "apps/dashboard/src/routes/api/browser-errors.ts":
    "a guest's browser has errors too: same origin, limited size and number",
  "apps/web/src/routes/api/browser-errors.ts":
    "a guest's browser has errors too: same origin, limited size and number",
}

test("every server route that writes says above why it needs no sign-in", () => {
  const found = globSync("apps/*/src/routes/**/*.{ts,tsx}").filter((file) =>
    /\b(POST|PUT|PATCH|DELETE|ANY)\b|\bhandlers\b(?!\s*:\s*\{)/.test(
      readFileSync(file, "utf8")
    )
  )
  expect(found.map((file) => file.replaceAll("\\", "/")).toSorted()).toEqual(
    Object.keys(writes)
  )
})
