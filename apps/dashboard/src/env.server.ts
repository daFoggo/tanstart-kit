import { env as auth, requireRedisOnVercel } from "@workspace/auth/env"
import { env } from "@workspace/core/env"

requireRedisOnVercel()
if (!env.REDIS_URL && !auth.WEB_ORIGIN) {
  throw new Error("Set WEB_ORIGIN on one server, or REDIS_URL on several")
}

export const appUrl = env.APP_URL
