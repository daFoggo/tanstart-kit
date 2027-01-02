import { sampleOrigin } from "@/lib/sample-people"
import { siteAddress } from "@/lib/site-address"

const ofAnIntegration = /^(KEYCLOAK_|REDIS_URL$|WEB_ORIGIN$)/

for (const name of Object.keys(process.env)) {
  if (ofAnIntegration.test(name)) delete process.env[name]
}
Object.assign(process.env, {
  APP_URL: siteAddress(process.env),
  API_BASE_URL: sampleOrigin,
  FASTAPI_AUTH_URL: `${sampleOrigin}/auth`,
  SESSION_SECRET: "public-secret-of-the-sample-people-of-tanstart-kit",
})
