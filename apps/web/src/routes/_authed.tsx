import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"

import { UserBar } from "@/features/auth/components/user-bar"
import { currentUserQuery } from "@/features/auth/queries"

// why: this only redirects guests, server functions protect the data
export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.query(currentUserQuery)
    if (!user) {
      throw redirect({
        to: "/login",
        search: { redirect: location.publicHref },
      })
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
