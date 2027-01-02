import { useQuery } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from "@tanstack/react-router"

import { themeQuery } from "@workspace/core/theme/queries"
import { NonceProvider } from "@workspace/ui/custom/csp"
import { PageProgress, SkipLink } from "@workspace/ui/custom/page"
import { Toaster } from "@workspace/ui/custom/toaster"
import { SiteHeader } from "@/components/site-header"
import { SearchButton } from "@/features/guides/components/search-button"
import { siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"
import appCss from "@/styles.css?url"
import { SiteNav } from "./-site-nav"

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  loader: ({ context }) =>
    context.queryClient.query({ ...themeQuery, staleTime: "static" }),
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: siteName,
      },
      { name: "robots", content: "noindex" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootDocument,
  component: Shell,
})

function Shell() {
  const isLoading = useRouterState({ select: (state) => state.isLoading })

  return (
    <>
      <SkipLink>{m.skip_link()}</SkipLink>
      <SiteHeader search={<SearchButton />} Menu={SiteNav} />
      {isLoading && <PageProgress label={m.page_loading()} />}
      <Outlet />
      <Toaster label={m.toast_region()} closeLabel={m.toast_close()} />
    </>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  const { data: theme } = useQuery(themeQuery)
  const nonce = useRouter().options.ssr?.nonce

  return (
    <html lang={getLocale()} className={theme === "system" ? undefined : theme}>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-svh flex-col">
        <NonceProvider nonce={nonce}>{children}</NonceProvider>
        <Scripts />
      </body>
    </html>
  )
}
