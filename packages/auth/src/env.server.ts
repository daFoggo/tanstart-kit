import { createEnv } from "@t3-oss/env-core"
import { env as core } from "@workspace/core/env"
import { z } from "zod/mini"

const httpUrl = z.url({ protocol: /^https?$/ })

export const env = createEnv({
  server: {
    SESSION_SECRET: z.optional(z.string().check(z.minLength(32))),
    FASTAPI_AUTH_URL: z.optional(
      httpUrl.check(z.overwrite((value) => value.replace(/\/+$/, "")))
    ),
    KEYCLOAK_ISSUER: z.optional(httpUrl),
    KEYCLOAK_CLIENT_ID: z.optional(z.string()),
    KEYCLOAK_CLIENT_SECRET: z.optional(z.string()),
    WEB_ORIGIN: z.optional(httpUrl),
    VERCEL: z.optional(z.string()),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

const keycloak = [
  env.KEYCLOAK_ISSUER,
  env.KEYCLOAK_CLIENT_ID,
  env.KEYCLOAK_CLIENT_SECRET,
]
if (keycloak.some(Boolean) && !keycloak.every(Boolean)) {
  throw new Error("Set all KEYCLOAK_ variables or none")
}
export const hasProvider = Boolean(env.FASTAPI_AUTH_URL || env.KEYCLOAK_ISSUER)
if (hasProvider && !env.SESSION_SECRET) {
  throw new Error("Set SESSION_SECRET")
}
if (
  core.APP_URL.startsWith("https:") &&
  env.SESSION_SECRET?.startsWith("change-me")
) {
  throw new Error("Replace the example SESSION_SECRET")
}

export function requireRedisOnVercel() {
  if (hasProvider && env.VERCEL && !core.REDIS_URL) {
    throw new Error("Set REDIS_URL: on Vercel two apps share it to refresh")
  }
}
