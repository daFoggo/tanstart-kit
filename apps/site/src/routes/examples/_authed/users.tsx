import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"

import { ExamplePage } from "@/features/examples/components/example-page"
import { UserList } from "@/features/users/components/user-list"
import { usersQuery } from "@/features/users/queries"
import {
  usersSearchDefaults,
  usersSearchSchema,
} from "@/features/users/schemas"
import { lastPage } from "@/lib/pages"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/users")({
  validateSearch: usersSearchSchema,
  search: { middlewares: [stripSearchParams(usersSearchDefaults)] },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ context, deps }) => {
    const { total } = await context.queryClient.query(usersQuery(deps))
    const last = lastPage(total)
    if (deps.page > last) {
      throw redirect({ to: "/examples/users", search: { page: last } })
    }
  },
  head: () => ({ meta: [{ title: m.users_title() }] }),
  component: Users,
})

function Users() {
  return (
    <ExamplePage name="users">
      <UserList search={Route.useLoaderDeps()} />
    </ExamplePage>
  )
}
