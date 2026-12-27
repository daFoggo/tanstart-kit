import {
  createStartHandler,
  defaultStreamHandler,
  setResponseStatus,
} from "@tanstack/react-start/server"

import { ApiError } from "../errors/api-error"
import { currentRequest, logError } from "./log.server"

export const renderPage = createStartHandler(async (context) => {
  for (const match of context.router.stores.matches.get()) {
    if (match.status === "error") {
      logError("loader", context.request, match.error)
      if (match.error instanceof ApiError) {
        setResponseStatus(match.error.status)
      }
    }
  }
  const response = await defaultStreamHandler(context)
  if (currentRequest.getStore()?.renderFailed) setResponseStatus(500)
  return response
})
