import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import {
  Outlet,
  createFileRoute,
  isRedirect,
  notFound,
  redirect,
} from "@tanstack/react-router"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"

import { AppHeader } from "@/components/app-header"
import { AppSidebar } from "@/components/app-sidebar"
import { UserMenu } from "@/features/auth/components/user-menu"
import { currentUserQuery } from "@/features/auth/queries"
import { sidebarOpenQuery } from "@/features/sidebar/queries"
import { loginSearchSchema } from "@/lib/return-address"

export const Route = createFileRoute("/_authed")({
  beforeLoad: async ({ context, location, matches }) => {
    try {
      await context.queryClient.query(currentUserQuery)
    } catch (error) {
      if (isRedirect(error)) {
        if (matches.at(-1)?.routeId === "/_authed/$") {
          // why: the server sends the queries with the page, and a redirect in one of them cannot be serialized, https://tanstack.com/router/latest/docs/integrations/query
          context.queryClient.removeQueries({
            queryKey: currentUserQuery.queryKey,
          })
          throw notFound()
        }
        const { error: reason } = loginSearchSchema.parse(error.options.search)
        throw redirect({
          to: "/login",
          search: { redirect: location.publicHref, error: reason },
        })
      }
      if (!context.queryClient.getQueryData(currentUserQuery.queryKey)) {
        throw error
      }
    }
  },
  loader: async ({ context }) => {
    await context.queryClient.query(sidebarOpenQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: Shell,
})

function Shell() {
  const { data: isOpen } = useSuspenseQuery(sidebarOpenQuery)
  const { data: user } = useSuspenseQuery(currentUserQuery)
  const queryClient = useQueryClient()

  return (
    <SidebarProvider
      open={isOpen}
      onOpenChange={(open) => {
        queryClient.setQueryData(sidebarOpenQuery.queryKey, open)
      }}
    >
      <TooltipProvider>
        <AppSidebar roles={user.roles}>
          <UserMenu />
        </AppSidebar>
        <div data-user={user.id} className="flex min-w-0 flex-1 flex-col">
          <AppHeader roles={user.roles} />
          <Outlet />
        </div>
      </TooltipProvider>
    </SidebarProvider>
  )
}
