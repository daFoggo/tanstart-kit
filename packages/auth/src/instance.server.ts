import { env as core } from "@workspace/core/env"
import { requestIdHeader } from "@workspace/core/request/log"
import { redis } from "@workspace/core/redis"

import { createAuth } from "./auth.server"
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
if (Object.keys(providers).length === 0) {
  throw new Error("Set a sign-in provider, see apps/web/.env.example")
}

export const auth = createAuth({
  cookieName: "web",
  secret: env.SESSION_SECRET,
  appUrl: core.APP_URL,
  providers,
  store: redis,
  webOrigin: env.WEB_ORIGIN,
})
