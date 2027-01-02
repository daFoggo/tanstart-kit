import { globSync, readFileSync } from "node:fs"

import { Visitor, parseSync } from "vite-plus"
import type { ESTree } from "vite-plus"
import { expect, test } from "vite-plus/test"

const guards = new Set(["requireUser", "requireSession"])

function isGuard(item: ESTree.Node | null) {
  if (item?.type === "Identifier") return guards.has(item.name)
  return (
    item?.type === "CallExpression" &&
    item.callee.type === "Identifier" &&
    item.callee.name === "requireRole"
  )
}

const reason = /^\/\/ open to guests: \S/

function functionsIn(source: string, file = "a.ts") {
  const { program, errors } = parseSync(file, source)
  expect(errors).toEqual([])

  const names = new Set(["createServerFn"])
  const read = new Set<number>()
  const uses: number[] = []
  const functions: { name: string; isGuarded: boolean }[] = []
  const lines = source.split("\n")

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
            const line = source.slice(0, id.start).split("\n").length
            const isOpen = reason.test(lines[line - 2] ?? "")
            functions.push({ name: id.name, isGuarded: isGuarded || isOpen })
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

test("every server function has a guard, or says above it why it is open to guests", () => {
  const unguarded = files.flatMap(({ path, found }) =>
    found.functions
      .filter(({ isGuarded }) => !isGuarded)
      .map(({ name }) => `${path} ${name}`)
  )
  expect(unguarded).toEqual([])
})

test("every use of createServerFn can be read", () => {
  expect(
    files.flatMap(({ path, found }) =>
      found.unread.map((text) => `${path} ${text}`)
    )
  ).toEqual([])
})

test("a guard or a reason counts only on the function that has it", () => {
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
// open to guests: it reads a setting of this browser
export const h = make().handler(() => read())
// open to guests:
export const i = make().handler(() => read())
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
      { name: "h", isGuarded: true },
      { name: "i", isGuarded: false },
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

const writing = new Set(["POST", "PUT", "PATCH", "DELETE", "ANY"])
const routeMakers = new Set(["createFileRoute", "createRootRouteWithContext"])

function readPlain(node: ESTree.Node) {
  if (node.type !== "ObjectExpression") return null
  const entries = new Map<string, ESTree.Node>()
  for (const property of node.properties) {
    if (property.type !== "Property" || property.computed) return null
    const { key, value } = property
    if (key.type === "Identifier") entries.set(key.name, value)
    if (key.type === "Literal") entries.set(String(key.value), value)
  }
  return entries
}

function optionsMayWrite(node: ESTree.Node) {
  const options = readPlain(node)
  if (!options) return true
  const server = options.get("server")
  if (!server) return false
  const parts = readPlain(server)
  if (!parts) return true
  const handlers = parts.get("handlers")
  if (!handlers) return false
  const methods = readPlain(handlers)
  return !methods || [...methods.keys()].some((name) => writing.has(name))
}

function mayWrite(source: string, file = "a.tsx") {
  const { program, errors } = parseSync(file, source)
  expect(errors).toEqual([])
  let found = false
  new Visitor({
    CallExpression({ callee, arguments: [options] }) {
      const isRoute =
        (callee.type === "Identifier" && callee.name === "createRootRoute") ||
        (callee.type === "CallExpression" &&
          callee.callee.type === "Identifier" &&
          routeMakers.has(callee.callee.name))
      if (isRoute && options) found ||= optionsMayWrite(options)
    },
  }).visit(program)
  return found
}

test.each([
  ["server: { handlers: { POST: answer } }", true],
  ["server: { handlers: { GET: read, ANY: answer } }", true],
  ['server: { handlers: { "DELETE": answer } }', true],
  ["server: { handlers: { GET: read, ...more } }", true],
  ["server: { handlers: { [method]: answer } }", true],
  ["server: { handlers: ({ createHandlers }) => createHandlers(all) }", true],
  ["server: { handlers }", true],
  ["server: { ...shared }", true],
  ["server", true],
  ["server: shared", true],
  ["...shared", true],
  ["server: { handlers: { GET: read } }", false],
  ["server: { middleware: [log] }", false],
  ['component: () => <form method="POST" />', false],
  ["// a POST goes elsewhere\n component: Page", false],
])("a route with { %s } may write: %s", (options, expected) => {
  const source = `export const Route = createFileRoute("/a")({ ${options} })`
  expect(mayWrite(source)).toBe(expected)
})

test("the options of a route that are not written out may write", () => {
  expect(mayWrite('export const Route = createFileRoute("/a")(options)')).toBe(
    true
  )
})

test("every server route that writes says above why it needs no sign-in", () => {
  const found = globSync("apps/*/src/routes/**/*.{ts,tsx}").filter((file) =>
    mayWrite(readFileSync(file, "utf8"), file)
  )
  expect(found.map((file) => file.replaceAll("\\", "/")).toSorted()).toEqual(
    Object.keys(writes).toSorted()
  )
})
