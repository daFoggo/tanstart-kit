import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"

import { UsersPage } from "@/features/users/components/users-page"
import { usersQuery } from "@/features/users/queries"
import {
  usersSearchDefaults,
  usersSearchSchema,
} from "@/features/users/schemas"
import { lastPage } from "@/lib/pages"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/users")({
  validateSearch: usersSearchSchema,
  search: { middlewares: [stripSearchParams(usersSearchDefaults)] },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ context, deps }) => {
    const { total } = await context.queryClient.query(usersQuery(deps))
    const last = lastPage(total)
    if (deps.page > last) {
      throw redirect({ to: "/users", search: { page: last } })
    }
  },
  head: () => ({ meta: [{ title: m.users_title() }] }),
  component: Users,
})

function Users() {
  return <UsersPage search={Route.useLoaderDeps()} />
}
