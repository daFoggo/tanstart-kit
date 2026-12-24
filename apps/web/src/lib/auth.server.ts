import { fastapi } from "@workspace/auth/providers/fastapi"
import { keycloak } from "@workspace/auth/providers/keycloak"
import { createAuth } from "@workspace/auth/server"
import type { Provider } from "@workspace/auth/types"

import { env } from "@/env.server"
import { requestIdHeader } from "./log.server"

// why: sessions store these ids, so renaming one signs its users out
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

export const auth = createAuth({
  cookieName: "web",
  secret: env.SESSION_SECRET,
  appUrl: env.APP_URL,
  providers,
})
