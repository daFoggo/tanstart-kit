import { createServerEntry } from "@tanstack/react-start/server-entry"

import { readRequestId } from "../errors/api-error"
import { wantsPage } from "../errors/error-page"
import { currentRequest, logConsole, logError } from "./log.server"
import { renderPage } from "./start-handler.server"

const MAX_BODY_BYTES = 2_000_000
// why: each piece waits in the copy as an object of its own, so two million of one byte fill the memory, https://streams.spec.whatwg.org/#queue-with-sizes
const MAX_PIECES = Math.ceil(MAX_BODY_BYTES / 256)

type Options = {
  appUrl: string
  errorPage: (failure: {
    status: number
    request: Request
    requestId?: string
  }) => Response
  paraglideMiddleware: (
    request: Request,
    render: () => ReturnType<typeof renderPage>,
    options: { effectiveRequestUrl: (request: Request) => URL }
  ) => Promise<Response>
}

async function findBodyFault(request: Request) {
  if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) return 413
  if (!request.body) return undefined
  // why: Node answers only after a cancelled body has ended, so what is too much stays unread, https://nodejs.org/api/webstreams.html#readablestreamvaluesoptions
  const pieces = request.clone().body?.values({ preventCancel: true }) ?? []
  let bytes = 0
  let count = 0
  try {
    for await (const piece of pieces) {
      bytes += piece.byteLength
      count += 1
      if (bytes > MAX_BODY_BYTES || count > MAX_PIECES) return 413
    }
  } catch {
    return 400
  }
  return undefined
}

export function createEntry({
  appUrl,
  errorPage,
  paraglideMiddleware,
}: Options) {
  if (import.meta.env.PROD) logConsole()

  const fetchInLanguage: typeof renderPage = (request, options) =>
    paraglideMiddleware(request, () => renderPage(request, options), {
      effectiveRequestUrl: ({ url }) => {
        const { pathname, search } = new URL(url)
        return Object.assign(new URL(appUrl), { pathname, search })
      },
    })

  return createServerEntry({
    fetch: (request, options) =>
      currentRequest.run({ id: crypto.randomUUID(), request }, async () => {
        const fault = await findBodyFault(request)
        if (fault) return new Response(null, { status: fault })
        try {
          return await fetchInLanguage(request, options)
        } catch (error) {
          if (
            import.meta.env.DEV ||
            request.signal.aborted ||
            !wantsPage(request)
          ) {
            throw error
          }
          const requestId = readRequestId(logError("route", request, error))
          return errorPage({ status: 500, request, requestId })
        }
      }),
  })
}
