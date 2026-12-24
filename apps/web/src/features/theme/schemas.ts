import { z } from "zod/mini"

export const themeSchema = z.enum(["system", "light", "dark"])

export type Theme = z.infer<typeof themeSchema>
