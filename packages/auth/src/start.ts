import { createCsrfMiddleware, createStart } from "@tanstack/react-start"
import {
  errorAdapter,
  errorMiddleware,
  securityMiddleware,
} from "@workspace/core/request/middleware"
import { fetchServerFn } from "@workspace/core/request/server-fn-fetch"

import { sessionMiddleware } from "./session"

export function createAppStart(getUrlOrigin: () => string) {
  const csrfMiddleware = createCsrfMiddleware({
    filter: ({ handlerType, request }) =>
      handlerType === "serverFn" ||
      !["GET", "HEAD", "OPTIONS"].includes(request.method),
    origin: (value) => value === getUrlOrigin(),
  })
  return createStart(() => ({
    requestMiddleware: [securityMiddleware, csrfMiddleware, sessionMiddleware],
    functionMiddleware: [errorMiddleware],
    serializationAdapters: [errorAdapter],
    serverFns: { fetch: fetchServerFn },
  }))
}
