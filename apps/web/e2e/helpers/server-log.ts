import { readFile } from "node:fs/promises"

import { z } from "zod/mini"

const lineSchema = z.looseObject({
  kind: z.string(),
  requestId: z.optional(z.string()),
  message: z.optional(z.string()),
  status: z.optional(z.number()),
})

export async function readLog(file: string) {
  const text = await readFile(file, "utf8")
  return text
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map((line) => lineSchema.parse(JSON.parse(line)))
}
