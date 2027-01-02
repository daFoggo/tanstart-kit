import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { dirname, join, posix } from "node:path"

import { marked } from "marked"
import type { MarkedToken, Token, Tokens } from "marked"
import { bundledLanguages, codeToTokens } from "shiki"
import type { BundledLanguage } from "shiki"
import type { Plugin } from "vite-plus"

import { slugOf } from "../../tooling/heading-slug"
import type { Colored } from "./src/components/code"
import { repository } from "./src/lib/site"
import type { Guide, Node, Part } from "./src/features/guides/types"

const folder = join(import.meta.dirname, "../../docs")
const pathOf = (name: string) => join(folder, `${name}.md`)

const LIST = "virtual:guides"
const PARTS = "virtual:guide-parts"
const ONE = "virtual:guide/"

const names = () =>
  readdirSync(folder)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.slice(0, -".md".length))

const read = (name: string) =>
  marked.lexer(readFileSync(pathOf(name), "utf8").replaceAll("\r\n", "\n"))

function toGitHub(path: string, hash: string) {
  const isFolder = statSync(join(folder, path)).isDirectory()
  const url = new URL(
    `docs/${path}`,
    `${repository}/${isFolder ? "tree" : "blob"}/main/`
  )
  return url.href + hash
}

function toLink(name: string, href: string, nodes: Node[]): Node {
  if (/^(https?|mailto):/.test(href)) return ["a", href, nodes]
  const [link = "", id = ""] = href.split("#")
  if (link === "") return ["guide", name, id, nodes]
  const path = posix.normalize(link)
  if (!existsSync(join(folder, path))) {
    throw new Error(`docs/${name}.md: the link ${href} leads to no file`)
  }
  const guide = /^([\w-]+)\.md$/.exec(path)?.[1]
  return guide
    ? ["guide", guide, id, nodes]
    : ["a", toGitHub(path, id && `#${id}`), nodes]
}

const isKnown = (lang: string): lang is BundledLanguage =>
  Object.hasOwn(bundledLanguages, lang)
const isPlain = (lang = "") => lang === "" || lang === "text"

const isEntity = /&#?\w+;/

export async function colorCode(text: string, lang = ""): Promise<Colored[][]> {
  const { tokens } = await codeToTokens(text, {
    lang: isKnown(lang) ? lang : "text",
    themes: { light: "github-light-default", dark: "github-dark-default" },
    defaultColor: false,
  })
  return tokens.map((line) =>
    line.map(({ content, htmlStyle }) => [
      content,
      htmlStyle?.["--shiki-light"] ?? "",
      htmlStyle?.["--shiki-dark"] ?? "",
    ])
  )
}

async function toNode(name: string, token: MarkedToken): Promise<Node> {
  const all = (tokens: Token[]) => toNodes(name, tokens)
  const each = (cells: { tokens: Token[] }[]) =>
    Promise.all(cells.map(({ tokens }) => all(tokens)))
  switch (token.type) {
    case "heading": {
      const { depth, text, tokens } = token
      if (depth !== 2 && depth !== 3 && depth !== 4) break
      return ["heading", depth, slugOf(text), await all(tokens)]
    }
    case "paragraph":
      return ["p", await all(token.tokens)]
    case "blockquote":
      if (/^\[!\w+\]/.test(token.text)) break
      return ["blockquote", await all(token.tokens)]
    case "strong":
    case "em":
      return [token.type, await all(token.tokens)]
    case "text":
      if (token.tokens) return ["text", await all(token.tokens)]
      if (isEntity.test(token.raw)) break
      return token.text
    case "escape":
      return token.text
    case "codespan":
      return ["code", token.text]
    case "link":
      if (token.title || /^(?!https?:|mailto:)[\w+.-]+:/i.test(token.href))
        break
      return toLink(name, token.href, await all(token.tokens))
    case "code":
      if (!isKnown(token.lang ?? "") && !isPlain(token.lang)) break
      return ["pre", token.text, await colorCode(token.text, token.lang)]
    case "list": {
      const { ordered, start, items } = token
      if (ordered && start !== 1) break
      const isChecklist = items.some(({ task }) => task)
      if (isChecklist && !items.every(isOpenTask)) break
      const kind = ordered ? "ol" : "ul"
      return ["list", isChecklist ? "checks" : kind, await each(items)]
    }
    case "table":
      if (token.align.some(Boolean)) break
      return [
        "table",
        await each(token.header),
        await Promise.all(token.rows.map(each)),
      ]
    case "br":
    case "checkbox":
    case "def":
    case "del":
    case "hr":
    case "html":
    case "image":
    case "list_item":
    case "space":
  }
  throw new Error(
    `docs/${name}.md: the site cannot show this Markdown, ${token.type}: ${token.raw.trim()}`
  )
}

const isOpenTask = ({ task, checked }: Tokens.ListItem) => task && !checked

const isShown = (token: Token): token is MarkedToken =>
  token.type !== "space" && token.type !== "checkbox"

const toNodes = (name: string, tokens: Token[]): Promise<Node[]> =>
  Promise.all(tokens.filter(isShown).map((token) => toNode(name, token)))

const textOf = (node: Node): string => {
  if (typeof node === "string") return node
  if (node[0] === "code" || node[0] === "pre") return node[1]
  if (node[0] === "list") {
    return node[2].flatMap((item) => item.map(textOf)).join(" ")
  }
  if (node[0] === "table") {
    return [node[1], ...node[2]]
      .flatMap((row) => row.map((cell) => cell.map(textOf).join("")))
      .join(" ")
  }
  const inner = node.at(-1)
  return Array.isArray(inner) ? inner.map(textOf).join("") : ""
}

const isWords = (tokens: Token[] = []) =>
  tokens.every(({ type, raw }) => type === "text" && !isEntity.test(raw))

function describe(name: string) {
  const table = read("README").find(
    (token): token is Tokens.Table => token.type === "table"
  )
  const row = table?.rows.find(([, guide]) =>
    guide?.text.endsWith(`](${name}.md)`)
  )
  return row?.[0]?.text
}

export async function compile(
  name: string,
  tokens: Token[] = read(name),
  description = describe(name)
): Promise<Guide> {
  const [title, ...rest] = tokens
  if (
    title?.type !== "heading" ||
    title.depth !== 1 ||
    !isWords(title.tokens)
  ) {
    throw new Error(`docs/${name}.md: the first line is not a title in words`)
  }
  const body = await toNodes(name, rest)
  const first = body.find((node) => node[0] === "p")
  const text =
    name === "README" && first
      ? textOf(first).replace(/(?<=\.) .*/s, "")
      : description
  if (!text) {
    throw new Error(
      `docs/${name}.md: the table in docs/README.md has no row for it`
    )
  }
  if (text === title.text) {
    throw new Error(
      `docs/${name}.md: its row in docs/README.md repeats the title, say what the guide is for`
    )
  }
  const contents = body.flatMap((node) =>
    typeof node !== "string" && node[0] === "heading" && node[1] < 4
      ? [{ id: node[2], title: textOf(node), isInner: node[1] === 3 }]
      : []
  )
  const ids = body.flatMap((node) =>
    typeof node !== "string" && node[0] === "heading" ? [node[2]] : []
  )
  if (ids.includes("") || new Set(ids).size < ids.length) {
    throw new Error(
      `docs/${name}.md: two headings have the same address, or one has none`
    )
  }
  return { name, title: title.text, description: text, contents, body }
}

export const readGuides = () =>
  Promise.all(names().map((name) => compile(name)))

export function split({ name, title, body }: Guide) {
  const parts: Part[] = [{ name, guide: title, id: "", title, text: "" }]
  for (const node of body) {
    if (node[0] === "heading") {
      parts.push({
        name,
        guide: title,
        id: node[2],
        title: textOf(node),
        text: "",
      })
    } else {
      const last = parts.at(-1)
      if (last)
        last.text = `${last.text} ${textOf(node)}`
          .replaceAll(/\s+/g, " ")
          .trim()
    }
  }
  return parts
}

export const toExport = (name: string, value: unknown) =>
  `export const ${name} = JSON.parse(${JSON.stringify(JSON.stringify(value))})`

export const guides = (): Plugin => ({
  name: "guides",
  configureServer({ watcher }) {
    // why: no module has read a new file yet, so Vite reloads none for it, https://vite.dev/guide/api-plugin.html#configureserver
    watcher.add(folder)
    watcher.on("add", (path) => {
      if (dirname(path) === folder) watcher.emit("change", pathOf("README"))
    })
  },
  resolveId: (id) =>
    id === LIST || id === PARTS || id.startsWith(ONE) ? `\0${id}` : undefined,
  async load(id) {
    if (!id.startsWith("\0virtual:guide")) return undefined
    const asked = id.slice(1)
    for (const name of names()) this.addWatchFile(pathOf(name))
    if (asked.startsWith(ONE)) {
      return toExport("guide", await compile(asked.slice(ONE.length)))
    }
    const all = await readGuides()
    if (asked === PARTS) return toExport("parts", all.flatMap(split))
    const files = all.map(
      ({ name }) => `${JSON.stringify(name)}: () => import("${ONE}${name}")`
    )
    return [
      toExport(
        "guides",
        all.map(({ name, title }) => ({ name, title }))
      ),
      `export const files = { ${files.join(", ")} }`,
    ].join("\n")
  },
})
