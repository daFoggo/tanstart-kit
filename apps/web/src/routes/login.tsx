import { safeReturnTo } from "@workspace/auth/return-to"
import { createFileRoute, redirect } from "@tanstack/react-router"

import { LoginPage } from "@/features/auth/components/login-page"
import { currentUserQuery, signInOptionsQuery } from "@/features/auth/queries"
import { loginSearchSchema } from "@/features/auth/schemas"
import { hasDashboard } from "@/lib/dashboard"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"

const returnAddress = (asked = hasDashboard ? "/dashboard" : "/") =>
  safeReturnTo(localizeHref(asked))

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps }) => {
    const [user] = await Promise.all([
      queryClient.query(currentUserQuery).catch(() => null),
      queryClient.query(signInOptionsQuery),
    ])
    if (user && !deps.error) {
      throw redirect({
        href: returnAddress(deps.redirect),
        reloadDocument: true,
      })
    }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () => ({ meta: [{ title: m.login_title() }] }),
  component: Login,
})

function Login() {
  const search = Route.useSearch()
  return (
    <LoginPage returnTo={returnAddress(search.redirect)} error={search.error} />
  )
}
