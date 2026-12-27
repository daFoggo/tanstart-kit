import { useQuery } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router"

import { themeQuery } from "@workspace/core/theme/queries"
import { NonceProvider } from "@workspace/ui/components/csp"
import { Toaster } from "@workspace/ui/components/toast"
import appCss from "@workspace/ui/globals.css?url"
import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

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
        title: env.VITE_APP_TITLE,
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
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const { data: theme } = useQuery(themeQuery)
  const nonce = useRouter().options.ssr?.nonce

  return (
    <html lang={getLocale()} className={theme === "system" ? undefined : theme}>
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-svh flex-col">
        <NonceProvider nonce={nonce}>
          {children}
          <Toaster label={m.toast_region()} closeLabel={m.toast_close()} />
        </NonceProvider>
        <Scripts />
      </body>
    </html>
  )
}
