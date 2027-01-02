import { sessionMiddleware } from "@workspace/auth/session"
import { createAppStart } from "@workspace/core/request/start"

import { getUrlOrigin } from "@/paraglide/runtime"

export const startInstance = createAppStart(getUrlOrigin, [sessionMiddleware])
