import { createEntry } from "@workspace/core/request/server-entry"

import { appUrl } from "@/env.server"
import { errorPage } from "@/lib/error-page"
import { paraglideMiddleware } from "@/paraglide/server"

export default createEntry({ appUrl, errorPage, paraglideMiddleware })
