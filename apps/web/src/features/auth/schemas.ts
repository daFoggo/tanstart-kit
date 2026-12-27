import { safeReturnTo } from "@workspace/auth/return-to"
import { z } from "zod/mini"

export const signInSchema = z.object({
  provider: z.string(),
  email: z.string().check(z.trim(), z.email(), z.maxLength(254)),
  password: z.string().check(z.minLength(1), z.maxLength(128)),
})

export const loginSearchSchema = z.object({
  redirect: z.optional(
    z.catch(z.pipe(z.string(), z.transform(safeReturnTo)), "/")
  ),
  error: z.optional(z.catch(z.enum(["failed", "ended"]), "failed")),
})
