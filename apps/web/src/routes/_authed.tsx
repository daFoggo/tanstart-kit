import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"

import { UserBar } from "@/features/auth/components/user-bar"
import { currentUserQuery } from "@/features/auth/queries"

// Sends guests to the sign-in page. It protects no data: server functions do.
export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.query(currentUserQuery)
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } })
    }
    return { user }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: Authed,
})

function Authed() {
  const name = Route.useRouteContext({ select: ({ user }) => user.name })
  return (
    <>
      <UserBar name={name} />
      <Outlet />
    </>
  )
}
