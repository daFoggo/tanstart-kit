import { execFileSync, execSync } from "node:child_process"
import {
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import { dirname } from "node:path"

export const read = (file: string) =>
  readFileSync(file, "utf8").replaceAll("\r\n", "\n")

type Block = { verb: string; path: string; code: string }

export const blocksOf = (text: string): Block[] =>
  [
    ...text.matchAll(
      /^(?:(Add to|Change) )?`((?:apps|packages|tooling)\/[^`\s]+)`:\n\n```\w+\n([\s\S]*?)^```$/gm
    ),
  ].map(([, verb = "", path = "", code = ""]) => ({ verb, path, code }))

const replaceOnce = (text: string, old: string, next: string) => {
  const parts = text.split(old)
  if (parts.length !== 2) {
    throw new Error(`found ${parts.length - 1} times, not once:\n${old}`)
  }
  return parts.join(next)
}

const side = (lines: string[], sign: string) =>
  lines
    .filter((line) => line === "" || line[0] === sign || line[0] === " ")
    .map((line) => `${line.slice(1)}\n`)
    .join("")

export function paste({ verb, code }: Omit<Block, "path">, before: string) {
  if (verb === "Add to") {
    const entries = code.replace(/^\{\n/, "").replace(/\n\}\n$/, "")
    return replaceOnce(before, "\n}\n", `,\n${entries}\n}\n`)
  }
  if (verb === "Change") {
    return code.split(/^@@\n/m).reduce((text, hunk) => {
      const lines = hunk.split("\n").slice(0, -1)
      return replaceOnce(text, side(lines, "-"), side(lines, "+"))
    }, before)
  }
  return code
}

export const addedPackages = (text: string) =>
  [
    ...text.matchAll(/^\s*(pnpm (?:--filter \S+ )?add ([^<#\n]+))(?:#.*)?$/gm),
  ].map(([, command = "", list = ""]) => ({
    command,
    packages: list
      .split(/\s+/)
      .filter((word) => word && !word.startsWith("-"))
      .map((word) => word.replace(/(?<=.)@.*$/, "")),
  }))

const unreadDiffs = (text: string) =>
  text.split(/^```diff$/m).length -
  1 -
  blocksOf(text).filter(({ verb }) => verb === "Change").length

if (import.meta.main) {
  if (execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" })) {
    throw new Error("Commit first: this writes the code of the guides here.")
  }
  for (const guide of globSync("docs/*.md").toSorted()) {
    if (unreadDiffs(read(guide)) !== 0) {
      throw new Error(`${guide}: a diff block has no line "Change \`<path>\`:"`)
    }
    for (const block of blocksOf(read(guide))) {
      if (!block.verb && existsSync(block.path)) {
        throw new Error(`${guide}: ${block.path} exists already`)
      }
      mkdirSync(dirname(block.path), { recursive: true })
      writeFileSync(
        block.path,
        paste(block, block.verb ? read(block.path) : "")
      )
    }
    for (const { command } of addedPackages(read(guide))) {
      execSync(command, { stdio: "inherit" })
    }
  }
  for (const options of ["", " --config e2e/vite.config.ts"]) {
    execSync(`pnpm --filter dashboard exec vp build${options}`, {
      stdio: "inherit",
    })
  }
}
