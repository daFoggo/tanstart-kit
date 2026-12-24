import { createCsrfMiddleware, createStart } from "@tanstack/react-start"

import { sessionMiddleware } from "@/lib/session"

// why: Start adds this check by itself only when this file does not exist
const csrfMiddleware = createCsrfMiddleware({
  filter: (context) => context.handlerType === "serverFn",
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware, sessionMiddleware],
}))
