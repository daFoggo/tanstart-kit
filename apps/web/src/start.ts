import { createCsrfMiddleware, createStart } from "@tanstack/react-start"

import { apiErrorAdapter } from "@/lib/api-error"
import { errorMiddleware, securityMiddleware } from "@/lib/middleware"
import { sessionMiddleware } from "@/lib/session"

const csrfMiddleware = createCsrfMiddleware({
  filter: (context) => context.handlerType === "serverFn",
})

export const startInstance = createStart(() => ({
  requestMiddleware: [securityMiddleware, csrfMiddleware, sessionMiddleware],
  functionMiddleware: [errorMiddleware],
  serializationAdapters: [apiErrorAdapter],
}))
