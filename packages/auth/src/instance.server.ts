import { env as core } from "@workspace/core/env"
import { requestIdHeader, writeLine } from "@workspace/core/request/log"
import { redis } from "@workspace/core/redis"

import { createAuth, guestsOnly } from "./auth.server"
import { env } from "./env.server"
import { fastapi } from "./providers/fastapi.server"
import { keycloak } from "./providers/keycloak.server"
import type { Provider } from "./types"

const providers: Record<string, Provider> = {}
if (env.FASTAPI_AUTH_URL) {
  providers.password = fastapi({
    name: "Password",
    url: env.FASTAPI_AUTH_URL,
    headers: requestIdHeader,
  })
}
if (
  env.KEYCLOAK_ISSUER &&
  env.KEYCLOAK_CLIENT_ID &&
  env.KEYCLOAK_CLIENT_SECRET
) {
  providers.keycloak = keycloak({
    issuer: env.KEYCLOAK_ISSUER,
    clientId: env.KEYCLOAK_CLIENT_ID,
    clientSecret: env.KEYCLOAK_CLIENT_SECRET,
  })
}
const hasNoProvider = Object.keys(providers).length === 0
if (hasNoProvider && import.meta.env.PROD) {
  writeLine({
    kind: "start",
    message: "No sign-in is set up: everyone is a guest. See docs/auth.md",
  })
}

export const auth =
  hasNoProvider || !env.SESSION_SECRET
    ? guestsOnly
    : createAuth({
        cookieName: "web",
        secret: env.SESSION_SECRET,
        appUrl: core.APP_URL,
        providers,
        store: redis,
        webOrigin: env.WEB_ORIGIN,
      })
