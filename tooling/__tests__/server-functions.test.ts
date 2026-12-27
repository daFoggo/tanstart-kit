import { globSync, readFileSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const open: Record<string, string> = {
  getCurrentUser: "tells a guest that nobody is signed in",
  getDisplayName: "answers a guest with no name",
  getSidebarOpen: "reads a setting of this browser",
  getSignedInUser: "sends a guest to the sign-in by itself",
  getSignInOptions: "the sign-in page needs it",
  getTheme: "reads a setting of this browser",
  saveTheme: "writes a setting of this browser",
  signIn: "the sign-in itself",
  signOut: "must work after the session has ended",
}

const guard =
  /\.middleware\(\[[^\]]*\b(requireUser|requireSession|requireRole\([^)]*\))[^\]]*\]\)/

function functionsIn(source: string) {
  return source
    .split(/^(?=.*\bcreateServerFn\()/m)
    .slice(1)
    .map((code) => ({
      name: /\bconst (\w+) = createServerFn\(/.exec(code)?.[1] ?? code,
      isGuarded: guard.test(code.split(".handler(")[0] ?? ""),
    }))
}

const all = globSync("{apps,packages}/*/src/**/*.{ts,tsx}", {
  exclude: ["**/__tests__/**"],
}).flatMap((file) => functionsIn(readFileSync(file, "utf8")))

test("every server function has a guard, or a reason above to be open", () => {
  expect(
    all
      .filter(({ isGuarded }) => !isGuarded)
      .map(({ name }) => name)
      .toSorted()
  ).toEqual(Object.keys(open).toSorted())
})

test("a guard counts only on the function that has it", () => {
  const source = `
export const a = createServerFn({ method: "GET" }).handler(() => read())
export const b = createServerFn({ method: "GET" })
  .middleware([requireRole("admin")])
  .handler(() => read())
export const c = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(() => requireUser)
`
  expect(functionsIn(source)).toEqual([
    { name: "a", isGuarded: false },
    { name: "b", isGuarded: true },
    { name: "c", isGuarded: false },
  ])
})
