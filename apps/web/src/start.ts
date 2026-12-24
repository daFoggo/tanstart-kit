import { createCsrfMiddleware, createStart } from "@tanstack/react-start"

import { forbiddenAdapter } from "@/lib/forbidden"
import { errorMiddleware, securityMiddleware } from "@/lib/middleware"
import { sessionMiddleware } from "@/lib/session"

// why: Start adds this check by itself only when this file does not exist
const csrfMiddleware = createCsrfMiddleware({
  filter: (context) => context.handlerType === "serverFn",
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityMiddleware, csrfMiddleware, sessionMiddleware],
  functionMiddleware: [errorMiddleware],
  serializationAdapters: [forbiddenAdapter],
}))
