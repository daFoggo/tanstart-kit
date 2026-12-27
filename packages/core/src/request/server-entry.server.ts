import { createServerEntry } from "@tanstack/react-start/server-entry"

import { readRequestId } from "../errors/api-error"
import { wantsPage } from "../errors/error-page"
import { currentRequest, logConsole, logError } from "./log.server"
import { renderPage } from "./start-handler.server"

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
