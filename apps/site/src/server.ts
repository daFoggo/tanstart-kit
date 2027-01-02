import "@/env.server"
import "@workspace/auth/instance"
import { env } from "@workspace/core/env"
import { createEntry } from "@workspace/core/request/server-entry"

import { errorPage } from "@/lib/error-page"
import { sampleOrigin } from "@/lib/sample-people"
import { answer } from "@/lib/sample.server"
import { paraglideMiddleware } from "@/paraglide/server"

const realFetch = globalThis.fetch
globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input)
  return url.startsWith(`${sampleOrigin}/`)
    ? answer(new Request(input, init))
    : realFetch(input, init)
}

export default createEntry({
  appUrl: env.APP_URL,
  errorPage,
  paraglideMiddleware,
})
