import { marked } from "marked"
import { expect, test } from "vite-plus/test"

import { compile, readGuides, split } from "../guides"
import { inOrder } from "../src/features/guides/groups"

const show = async (markdown: string) => {
  const { body } = await compile("x", marked.lexer(`# X\n\n${markdown}`), "x")
  return body
}

test("every guide can be shown, is in one group and has one place for each link", async () => {
  const guides = await readGuides()
  expect(guides.map(({ name }) => name).toSorted()).toEqual(inOrder.toSorted())
  for (const { name, contents, description } of guides) {
    const ids = contents.map(({ id }) => id)
    expect({ name, ids }).toEqual({ name, ids: [...new Set(ids)] })
    expect({ name, description }).not.toEqual({ name, description: "" })
  }
}, 30_000)

test.each([
  ["HTML", "<b>bold</b>"],
  ["a picture", "![A cat](cat.png)"],
  ["a line", "***"],
  ["crossed out text", "~~old~~"],
  ["a second title", "# Another"],
  ["a list that starts at three", "3. three"],
  ["a ticked box", "- [x] done"],
])("%s stops the build and names the file", async (_, markdown) => {
  await expect(show(markdown)).rejects.toThrow("docs/x.md: the site cannot")
})

test("a guide that the table of guides does not list stops the build", async () => {
  await expect(compile("x", marked.lexer("# X"))).rejects.toThrow(
    "docs/README.md has no row"
  )
})

test("links go to the page of a guide, or to the file on GitHub", async () => {
  const main = "https://github.com/daFoggo/tanstart-kit"
  expect(
    await show("[a](auth.md#require-a-role) [b](#here) [c](auth.md)")
  ).toEqual([
    [
      "p",
      [
        ["guide", "auth", "require-a-role", ["a"]],
        " ",
        ["guide", "x", "here", ["b"]],
        " ",
        ["guide", "auth", "", ["c"]],
      ],
    ],
  ])
  expect(
    await show("[a](../README.md#deploy) [b](sdlc/) [c](https://a.test/)")
  ).toEqual([
    [
      "p",
      [
        ["a", `${main}/blob/main/README.md#deploy`, ["a"]],
        " ",
        ["a", `${main}/tree/main/docs/sdlc/`, ["b"]],
        " ",
        ["a", "https://a.test/", ["c"]],
      ],
    ],
  ])
})

test("the search gets the text below each heading", async () => {
  const guide = await compile(
    "x",
    marked.lexer(
      "# X\n\nfirst `code`\n\n## Part two\n\n| a | b |\n|-|-|\n| c | d |"
    ),
    "x"
  )
  expect(split(guide)).toEqual([
    { name: "x", guide: "X", id: "", title: "X", text: "first code" },
    {
      name: "x",
      guide: "X",
      id: "part-two",
      title: "Part two",
      text: "a b c d",
    },
  ])
})
