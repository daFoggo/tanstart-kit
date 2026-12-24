import {
  createStartHandler,
  defaultStreamHandler,
  setResponseStatus,
} from "@tanstack/react-start/server"
import { createServerEntry } from "@tanstack/react-start/server-entry"

import { ForbiddenError } from "@/lib/forbidden"
import { logError } from "@/lib/log.server"

// why: a loader error becomes an error page, so no middleware ever sees it
const fetch = createStartHandler((context) => {
  for (const match of context.router.stores.matches.get()) {
    if (match.status === "error") {
      logError("loader", context.request, match.error)
      if (match.error instanceof ForbiddenError) setResponseStatus(403)
    }
  }
  return defaultStreamHandler(context)
})

export default createServerEntry({ fetch })
