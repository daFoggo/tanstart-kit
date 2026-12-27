import { env as auth, requireRedisOnVercel } from "@workspace/auth/env"
import "@workspace/auth/instance"
import { env } from "@workspace/core/env"

if (!env.API_BASE_URL) throw new Error("Set API_BASE_URL")
requireRedisOnVercel()
if (!env.REDIS_URL && !auth.WEB_ORIGIN) {
  throw new Error("Set WEB_ORIGIN on one server, or REDIS_URL on several")
}

export const appUrl = env.APP_URL
