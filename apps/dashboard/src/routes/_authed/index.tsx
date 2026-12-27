import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, isRedirect } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/components/page"

import { currentUserQuery } from "@/features/auth/queries"
import { displayNameQuery } from "@/features/preferences/queries"
import { NewestProjects } from "@/features/projects/components/newest-projects"
import { newestProjectsQuery } from "@/features/projects/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
    try {
      await context.queryClient.query(newestProjectsQuery)
    } catch (error) {
      if (isRedirect(error)) throw error
    }
  },
  head: () => ({ meta: [{ title: m.home_title() }] }),
  component: Overview,
})

function Overview() {
  const { data: user } = useSuspenseQuery(currentUserQuery)
  const { data: displayName } = useSuspenseQuery(displayNameQuery)

  return (
    <Page>
      <PageHeading title={m.home_hello({ name: displayName ?? user.name })} />
      <NewestProjects />
    </Page>
  )
}
