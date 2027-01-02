import { z } from "zod/mini"

export const signInSchema = z.object({
  provider: z.string(),
  email: z.string().check(z.trim(), z.email(), z.maxLength(254)),
  password: z.string().check(z.minLength(1), z.maxLength(128)),
})
