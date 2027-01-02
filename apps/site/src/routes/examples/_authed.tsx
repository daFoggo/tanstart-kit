import { useSuspenseQuery } from "@tanstack/react-query"
import {
  Outlet,
  createFileRoute,
  isRedirect,
  redirect,
} from "@tanstack/react-router"

import { currentUserQuery } from "@/features/auth/queries"
import { SampleBar } from "@/features/sample/components/sample-bar"

export const Route = createFileRoute("/examples/_authed")({
  beforeLoad: async ({ context, location }) => {
    try {
      await context.queryClient.query(currentUserQuery)
    } catch (error) {
      if (isRedirect(error)) {
        throw redirect({
          to: "/login",
          search: { redirect: location.publicHref },
          reloadDocument: true,
        })
      }
      if (!context.queryClient.getQueryData(currentUserQuery.queryKey)) {
        throw error
      }
    }
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: Authed,
})

function Authed() {
  const { data: user } = useSuspenseQuery(currentUserQuery)

  return (
    <div data-user={user.id} className="flex min-w-0 flex-1 flex-col">
      <SampleBar user={user} />
      <Outlet />
    </div>
  )
}
