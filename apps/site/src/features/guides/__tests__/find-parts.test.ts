import { expect, test } from "vite-plus/test"

import { findParts } from "../find-parts"

const part = (title: string, text: string) => ({
  name: "auth",
  guide: "Sign-in",
  id: title.toLowerCase(),
  title,
  text,
})
const parts = [
  part("Cookies", "The session is in a cookie."),
  part("Session", "It ends after an hour."),
  part("Redis", `${"word ".repeat(40)}session ${"word ".repeat(40)}`),
]
const titles = (asked: string) =>
  findParts(parts, asked).map(({ title }) => title)

test("a match in the title comes first", () => {
  expect(titles("SESSION")).toEqual(["Session", "Cookies", "Redis"])
})

test("every word must be there, in the part or in the name of its guide", () => {
  expect(titles("cookie session")).toEqual(["Cookies"])
  expect(titles("sign-in hour")).toEqual(["Session"])
  expect(titles("session nothing")).toEqual([])
  expect(titles("  ")).toEqual([])
})

test("a result shows a match at the very end", () => {
  const end = [part("End", `${"word ".repeat(40)}session`)]
  expect(findParts(end, "session")[0]?.text).toMatch(/^… word .*session$/)
})

test("a result shows the words around the match", () => {
  const text = findParts(parts, "session").at(-1)?.text
  expect(text).toMatch(/^… word .*session.*…$/)
  expect(text?.length).toBeLessThan(130)
})
