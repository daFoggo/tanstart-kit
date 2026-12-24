import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import type { AnyRouter } from "@tanstack/router-core"
import {
  createIsomorphicFn,
  getGlobalStartContext,
} from "@tanstack/react-start"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"

import { DefaultError } from "@/components/default-error"
import { DefaultNotFound } from "@/components/default-not-found"
import { createErrorWatcher } from "@/lib/report-error"
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime"
import { routeTree } from "./routeTree.gen"

const getNonce = createIsomorphicFn()
  .server(() => {
    try {
      return getGlobalStartContext()?.nonce
    } catch {
      // why: Start also builds a router after the request, to resolve a redirect
      return undefined
    }
  })
  .client(
    () =>
      document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')
        ?.content
  )

const watchErrors = createIsomorphicFn().client((router: AnyRouter) => {
  router.stores.published.subscribe(createErrorWatcher())
})

export function getRouter() {
  // why: a client shared between requests leaks one visitor's data to another
  const queryClient = new QueryClient({
    // why: a retry waits 7 s before it follows a redirect to sign-in, or shows an error
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    ssr: { nonce: getNonce() },
    rewrite: {
      input: ({ url }) => deLocalizeUrl(url),
      output: ({ url }) => localizeUrl(url),
    },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0, // why: Query decides what is fresh
    defaultErrorComponent: DefaultError,
    defaultNotFoundComponent: DefaultNotFound,
  })
  setupRouterSsrQueryIntegration({ router, queryClient })
  watchErrors(router)

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

declare module "@tanstack/router-core" {
  // why: react-router adds this method in the browser, but ships no type for it
  interface RouterReadableStore<TValue> {
    subscribe: (listener: (value: TValue) => void) => unknown
  }
}
