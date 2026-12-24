import { useQuery } from "@tanstack/react-query"
import type { QueryClient } from "@tanstack/react-query"
import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from "@tanstack/react-router"

import { NonceProvider } from "@workspace/ui/components/csp"
import { Toaster } from "@workspace/ui/components/toast"
import appCss from "@workspace/ui/globals.css?url"
import { LanguageSwitch } from "@/components/language-switch"
import { env } from "@/env"
import { ThemeSelect } from "@/features/theme/components/theme-select"
import { themeQuery } from "@/features/theme/queries"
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
      // why: publicPage() overrides it for the pages that search engines should show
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
          <footer className="mt-auto flex flex-wrap items-center gap-4 border-t px-6 py-2 text-sm">
            <ThemeSelect />
            <LanguageSwitch />
          </footer>
          <Toaster label={m.toast_region()} closeLabel={m.toast_close()} />
        </NonceProvider>
        <Scripts />
      </body>
    </html>
  )
}
