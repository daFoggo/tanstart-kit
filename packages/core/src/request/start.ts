import {
  createCsrfMiddleware,
  createStart,
  type AnyRequestMiddleware,
} from "@tanstack/react-start"

import { errorAdapter, errorMiddleware, securityMiddleware } from "./middleware"
import { fetchServerFn } from "./server-fn-fetch"

export function createAppStart<
  const T extends ReadonlyArray<AnyRequestMiddleware>,
>(getUrlOrigin: () => string, requestMiddleware: T) {
  const csrfMiddleware = createCsrfMiddleware({
    filter: ({ handlerType, request }) =>
      handlerType === "serverFn" ||
      !["GET", "HEAD", "OPTIONS"].includes(request.method),
    origin: (value) => value === getUrlOrigin(),
  })
  return createStart(() => ({
    requestMiddleware: [
      securityMiddleware,
      csrfMiddleware,
      ...requestMiddleware,
    ],
    functionMiddleware: [errorMiddleware],
    serializationAdapters: [errorAdapter],
    serverFns: { fetch: fetchServerFn },
  }))
}
