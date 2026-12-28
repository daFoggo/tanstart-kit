import { useQuery, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, isRedirect } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ApiError } from "@workspace/core/errors/api-error"
import { Page } from "@workspace/ui/components/page"

import { currentUserQuery } from "@/features/auth/queries"
import { displayNameQuery } from "@/features/preferences/queries"
import { NewProjectDialog } from "@/features/projects/components/new-project-dialog"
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
      return { wasForbidden: isForbiddenError(error) }
    }
    return { wasForbidden: false }
  },
  head: () => ({ meta: [{ title: m.home_title() }] }),
  component: Overview,
})

const isForbiddenError = (error: unknown) =>
  error instanceof ApiError && error.status === 403

function Overview() {
  const { wasForbidden } = Route.useLoaderData()
  const { data: user } = useSuspenseQuery(currentUserQuery)
  const { data: displayName } = useSuspenseQuery(displayNameQuery)
  const { data: projects, error } = useQuery(newestProjectsQuery)
  const isForbidden = !projects && (wasForbidden || isForbiddenError(error))

  return (
    <Page>
      <PageHeading title={m.home_hello({ name: displayName ?? user.name })}>
        {!isForbidden && <NewProjectDialog />}
      </PageHeading>
      <NewestProjects isForbidden={isForbidden} />
    </Page>
  )
}
