import { isNotFound } from "@tanstack/react-router"
import type { AnyRouteMatch } from "@tanstack/react-router"
import {
  createStartHandler,
  defaultStreamHandler,
  setResponseStatus,
} from "@tanstack/react-start/server"

import { ApiError } from "../errors/api-error"
import { currentRequest, logError } from "./log.server"

const leaveTitleToErrorPage = (match: AnyRouteMatch) => {
  match.meta = match.meta?.filter((tag) => !tag?.title)
}

export const renderPage = createStartHandler(async (context) => {
  const matches = context.router.stores.matches.get()
  const failed = matches.some(
    (match) =>
      // oxlint-disable-next-line no-underscore-dangle -- the router's mark for an address without a route
      match.status === "error" || match._notFound || isNotFound(match.error)
  )
  for (const match of matches) {
    if (failed) leaveTitleToErrorPage(match)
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
