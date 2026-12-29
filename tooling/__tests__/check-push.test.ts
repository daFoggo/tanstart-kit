import { expect, test } from "vite-plus/test"

import { refusePush } from "../check-push"

const fix = "fix: give the text the width of Allo"

test.each([
  ["a guess after a red run", "failure", fix],
  ["a cause without words", "failure", `${fix}\n\nCI-Cause: flaky`],
])("a push is refused: %s", (_, lastRun, messages) => {
  expect(refusePush(lastRun, messages)).toContain("CI-Cause:")
})

test.each([
  [
    "a red run with its cause",
    "failure",
    `${fix}\n\nCI-Cause: Linux rounds each letter to a whole pixel, seen in the container`,
  ],
  ["a green run", "success", fix],
  ["a run that was replaced or has not ended", "", fix],
  ["a cancelled run", "cancelled", fix],
])("a push goes out: %s", (_, lastRun, messages) => {
  expect(refusePush(lastRun, messages)).toBe("")
})
