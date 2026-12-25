import { safeReturnTo } from "@workspace/auth/return-to"
import { createFileRoute } from "@tanstack/react-router"

import { LoginPage } from "@/features/auth/components/login-page"
import { signInOptionsQuery } from "@/features/auth/queries"
import { loginSearchSchema } from "@/features/auth/schemas"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  loader: async ({ context }) => {
    await context.queryClient.query(signInOptionsQuery)
  },
  head: () => ({ meta: [{ title: m.login_title() }] }),
  component: Login,
})

function Login() {
  const { redirect = "/", error } = Route.useSearch()
  return (
    <LoginPage
      returnTo={safeReturnTo(localizeHref(redirect))}
      failed={error !== undefined}
    />
  )
}
