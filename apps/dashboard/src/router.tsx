import { QueryClient } from "@tanstack/react-query"
import { createRouter } from "@tanstack/react-router"
import type { AnyRoute, AnyRouter } from "@tanstack/router-core"
import {
  createIsomorphicFn,
  getGlobalStartContext,
} from "@tanstack/react-start"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"
import { createErrorWatcher } from "@workspace/core/errors/report-error"

import { DefaultError } from "@/components/default-error"
import { DefaultNotFound } from "@/components/default-not-found"
import { currentUserQuery } from "@/features/auth/queries"
import { menuFor } from "@/lib/menu"
import { deLocalizeUrl, localizeUrl } from "@/paraglide/runtime"
import { routeTree } from "./routeTree.gen"

const getNonce = createIsomorphicFn()
  .server(() => {
    try {
      return getGlobalStartContext()?.nonce
    } catch {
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

const loadMenu = createIsomorphicFn().client(
  (router: AnyRouter, queryClient: QueryClient) => {
    router.subscribe("onRendered", () => {
      const user = queryClient.getQueryData(currentUserQuery.queryKey)
      for (const { link } of menuFor(user?.roles ?? [])) {
        const route: AnyRoute = router.routesByPath[link.to]
        router.loadRouteChunk(route)?.catch(() => undefined)
      }
    })
  }
)

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 30_000, networkMode: "always" },
      mutations: { networkMode: "always" },
    },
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
    // why: a query that meets an ended session leaves the page, and pointing at a link must not do that, https://www.w3.org/WAI/WCAG22/Understanding/on-focus
    defaultPreload: false,
    defaultErrorComponent: DefaultError,
    defaultNotFoundComponent: DefaultNotFound,
  })
  setupRouterSsrQueryIntegration({ router, queryClient })
  watchErrors(router)
  loadMenu(router, queryClient)

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

declare module "@tanstack/router-core" {
  interface RouterReadableStore<TValue> {
    subscribe: (listener: (value: TValue) => void) => unknown
  }
}
