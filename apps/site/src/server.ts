import "@/env.server"
import { env } from "@workspace/core/env"
import { createEntry } from "@workspace/core/request/server-entry"

import { errorPage } from "@/lib/error-page"
import { paraglideMiddleware } from "@/paraglide/server"

export default createEntry({
  appUrl: env.APP_URL,
  errorPage,
  paraglideMiddleware,
})
