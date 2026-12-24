import { createFileRoute } from "@tanstack/react-router"

import { LoginPage } from "@/features/auth/components/login-page"
import { signInOptionsQuery } from "@/features/auth/queries"
import { loginSearchSchema } from "@/features/auth/schemas"

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  loader: async ({ context }) => {
    await context.queryClient.query(signInOptionsQuery)
  },
  component: Login,
})

function Login() {
  const { redirect = "/", error } = Route.useSearch()
  return <LoginPage returnTo={redirect} failed={error !== undefined} />
}
