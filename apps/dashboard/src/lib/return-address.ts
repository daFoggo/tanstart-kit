import { safeReturnTo } from "@workspace/auth/return-to"
import { z } from "zod/mini"

export const loginSearchSchema = z.object({
  redirect: z.optional(
    z.catch(z.pipe(z.string(), z.transform(safeReturnTo)), "/dashboard")
  ),
  error: z.catch(z.optional(z.literal("ended")), undefined),
})

const signInPage = /^(\/dashboard(?:\/vi)?)\/login(?=[/?#]|$)/

export const returnAddress = (asked: string) =>
  signInPage.exec(asked)?.[1] ?? asked
