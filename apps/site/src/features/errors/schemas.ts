import { z } from "zod/mini"

export const faultSchema = z.enum(["missing", "no-access", "down", "busy"])

export type Fault = z.output<typeof faultSchema>

export const noteAnswerSchema = z.enum([
  "forbidden",
  "broken",
  "unavailable",
  "saved",
])

export const noteSchema = z.object({
  text: z.string().check(z.trim(), z.minLength(1), z.maxLength(200)),
  answer: noteAnswerSchema,
})

export type Note = z.output<typeof noteSchema>
