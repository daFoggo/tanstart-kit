import { globSync, readFileSync } from "node:fs"

import { Visitor, parseSync } from "vite-plus"
import type { ESTree } from "vite-plus"
import { expect, test } from "vite-plus/test"

const isShort = (node: ESTree.Node | undefined) =>
  node?.type === "Literal" &&
  typeof node.value === "number" &&
  node.value < 10_000

function timedIn(source: string, file = "a.ts") {
  const { program, errors } = parseSync(file, source)
  expect(errors).toEqual([])
  const found: string[] = []
  const add = ({ start }: ESTree.Node) => {
    const line = source.slice(0, start).split("\n").length
    found.push(`${file}:${line} ${source.split("\n")[line - 1]?.trim()}`)
  }
  new Visitor({
    Property(node) {
      const isLimit =
        node.key.type === "Identifier" && node.key.name === "timeout"
      if (isLimit && isShort(node.value)) add(node)
    },
    CallExpression(node) {
      const { callee, arguments: given } = node
      if (callee.type === "Identifier" && callee.name === "setTimeout") {
        const [first] = given
        const isNextTurn =
          given.length === 1 && first?.type === "ArrowFunctionExpression"
        if (!isNextTurn) add(node)
      }
      if (callee.type !== "MemberExpression") return
      if (callee.property.type !== "Identifier") return
      const { name } = callee.property
      if (name === "waitForTimeout") add(node)
      if (/^set\w*Timeout$/.test(name) && isShort(given[0])) add(node)
    },
  }).visit(program)
  return found
}

test("no end-to-end test counts on the speed of the machine", () => {
  const found = globSync("apps/*/e2e/**/*.ts").flatMap((file) =>
    timedIn(readFileSync(file, "utf8"), file)
  )
  expect(found, "wait for the event itself, or hold the request").toEqual([])
})

test.each([
  ["expect(page).toHaveURL(url, { timeout: 3000 })", true],
  ["expect(done).toPass({ timeout: 9_999 })", true],
  ["expect(done).toPass({ timeout: 10_000 })", false],
  ["test.setTimeout(150_000)", false],
  ["test.setTimeout(3000)", true],
  ["page.setDefaultTimeout(2_000)", true],
  ["page.waitForTimeout(100)", true],
  ["await setTimeout(150)", true],
  ["new Promise((resolve) => setTimeout(resolve, holdWrites))", true],
  ["setTimeout(() => route.continue(), 1500)", true],
  ["setTimeout(() => {\n  route.abort()\n}, 1500)", true],
  ["setTimeout(() => { throw new Error() })", false],
])("reads %s", (source, isTimed) => {
  expect(timedIn(source)).toHaveLength(isTimed ? 1 : 0)
})
