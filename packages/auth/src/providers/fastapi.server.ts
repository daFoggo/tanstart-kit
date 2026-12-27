import { z } from "zod/mini"

import { AuthRejected } from "../types"
import type { PasswordProvider, Tokens } from "../types"

const tokensSchema = z.object({
  access_token: z.string(),
  expiration: z.iso.datetime({ offset: true }),
  refresh_token: z.string(),
  refresh_expiration: z.catch(
    z.optional(z.iso.datetime({ offset: true })),
    undefined
  ),
})
const signInSchema = z.extend(tokensSchema, {
  user_info: z.object({
    id: z.string(),
    name: z.string(),
    email: z.nullable(z.string()),
    roles: z.catch(z.array(z.string()), []),
  }),
})

function toTokens(body: z.infer<typeof tokensSchema>): Tokens {
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: Date.parse(body.expiration),
    refreshExpiresAt:
      body.refresh_expiration === undefined
        ? undefined
        : Date.parse(body.refresh_expiration),
  }
}

export function fastapi({
  name,
  url,
  headers,
}: {
  name: string
  url: string
  headers?: () => Record<string, string>
}): PasswordProvider {
  async function post(
    path: string,
    body: object,
    refusals: number[]
  ): Promise<unknown> {
    const response = await fetch(`${url}/${path}`, {
      method: "POST",
      headers: { ...headers?.(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    if (refusals.includes(response.status)) throw new AuthRejected()
    if (!response.ok) throw new Error(`${path} answered ${response.status}`)
    return response.json()
  }

  return {
    kind: "password",
    name,
    signIn: async (credentials) => {
      const body = signInSchema.parse(
        await post("sign-in", credentials, [400, 401, 403, 422])
      )
      return { tokens: toTokens(body), user: body.user_info }
    },
    refresh: async (refreshToken) =>
      toTokens(
        tokensSchema.parse(
          await post(
            "refresh",
            { refresh_token: refreshToken },
            [400, 401, 422]
          )
        )
      ),
  }
}
