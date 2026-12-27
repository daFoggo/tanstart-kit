import { requireRedisOnVercel } from "@workspace/auth/env"
import "@workspace/auth/instance"
import { env as core } from "@workspace/core/env"

import { hasDashboard } from "@/lib/dashboard"

if (hasDashboard) requireRedisOnVercel()

export const appUrl = core.APP_URL
