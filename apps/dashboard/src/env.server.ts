import {
  env as auth,
  hasProvider,
  requireRedisOnVercel,
} from "@workspace/auth/env"
import "@workspace/auth/instance"
import { env } from "@workspace/core/env"

requireRedisOnVercel()
if (hasProvider && !env.REDIS_URL && !auth.WEB_ORIGIN) {
  throw new Error("Set WEB_ORIGIN on one server, or REDIS_URL on several")
}

export const appUrl = env.APP_URL
