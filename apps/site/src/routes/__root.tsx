import { useQuery } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router"

import { themeQuery } from "@workspace/core/theme/queries"
import { NonceProvider } from "@workspace/ui/components/csp"
import { SkipLink } from "@workspace/ui/components/page"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import { SiteHeader } from "@/components/site-header"
import { GuideNav } from "@/features/guides/components/guide-nav"
import { SearchButton } from "@/features/guides/components/search-button"
import { siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"
import appCss from "@/styles.css?url"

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
  return (
    <SidebarProvider className="flex-col">
      <SkipLink>{m.site_skip()}</SkipLink>
      <SiteHeader search={<SearchButton />} Menu={GuideNav} />
      <Outlet />
    </SidebarProvider>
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
