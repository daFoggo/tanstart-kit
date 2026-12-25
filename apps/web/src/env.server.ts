import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

const httpUrl = z.url({ protocol: /^https?$/ })
// why: callers add "/path", and many backends answer 404 to "//path"
const backendUrl = httpUrl.check(
  z.overwrite((value) => value.replace(/\/+$/, ""))
)

export const env = createEnv({
  server: {
    APP_URL: httpUrl.check(
      z.refine((value) => {
        const { protocol, hostname } = new URL(value)
        return protocol === "https:" || hostname === "localhost"
      }, "must use https, except on localhost")
    ),
    SESSION_SECRET: z.string().check(z.minLength(32)),
    API_BASE_URL: backendUrl,
    FASTAPI_AUTH_URL: z.optional(backendUrl),
    KEYCLOAK_ISSUER: z.optional(httpUrl),
    KEYCLOAK_CLIENT_ID: z.optional(z.string()),
    KEYCLOAK_CLIENT_SECRET: z.optional(z.string()),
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
if (!env.FASTAPI_AUTH_URL && !env.KEYCLOAK_ISSUER) {
  throw new Error("Set FASTAPI_AUTH_URL or the KEYCLOAK_ variables")
}
if (
  env.APP_URL.startsWith("https:") &&
  env.SESSION_SECRET.startsWith("change-me")
) {
  throw new Error("Replace the example SESSION_SECRET")
}
