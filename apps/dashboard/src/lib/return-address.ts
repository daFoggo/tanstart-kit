import { safeReturnTo } from "@workspace/auth/return-to"
import { z } from "zod/mini"

import { locales } from "@/paraglide/runtime"

export const loginSearchSchema = z.object({
  redirect: z.optional(
    z.catch(z.pipe(z.string(), z.transform(safeReturnTo)), "/dashboard")
  ),
  error: z.catch(z.optional(z.literal("ended")), undefined),
})

const signInPage = new RegExp(
  `^(/dashboard(?:/(?:${locales.join("|")}))?)/login(?=[/?#]|$)`
)

export const returnAddress = (asked: string) =>
  signInPage.exec(asked)?.[1] ?? asked
