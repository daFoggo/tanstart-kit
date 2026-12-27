import { requireRedisOnVercel } from "@workspace/auth/env"
import { env as core } from "@workspace/core/env"

import { hasDashboard } from "@/lib/dashboard"

if (!core.API_BASE_URL) {
  throw new Error("Set API_BASE_URL")
}
if (hasDashboard) requireRedisOnVercel()

export const appUrl = core.APP_URL
