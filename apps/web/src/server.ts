import {
  createStartHandler,
  defaultStreamHandler,
  setResponseStatus,
} from "@tanstack/react-start/server"
import { createServerEntry } from "@tanstack/react-start/server-entry"

import { env } from "@/env.server"
import { ApiError } from "@/lib/api-error"
import { currentRequest, logConsole, logError } from "@/lib/log.server"
import { paraglideMiddleware } from "@/paraglide/server"

if (import.meta.env.PROD) logConsole()

// why: a loader error becomes an error page, so no middleware ever sees it
const fetch = createStartHandler((context) => {
  for (const match of context.router.stores.matches.get()) {
    if (match.status === "error") {
      logError("loader", context.request, match.error)
      if (match.error instanceof ApiError) {
        setResponseStatus(match.error.status)
      }
    }
  }
  return defaultStreamHandler(context)
})

export default createServerEntry({
  fetch: (request, options) =>
    currentRequest.run({ id: crypto.randomUUID(), request }, () =>
      paraglideMiddleware(request, () => fetch(request, options), {
        // why: full URLs in the page come from this origin, and a visitor can forge the host
        effectiveRequestUrl: ({ url }) => {
          const { pathname, search } = new URL(url)
          return Object.assign(new URL(env.APP_URL), { pathname, search })
        },
      })
    ),
})
