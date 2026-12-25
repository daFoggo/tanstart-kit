import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"

import { ProjectsPage } from "@/features/projects/components/projects-page"
import { projectsQuery } from "@/features/projects/queries"
import {
  PAGE_SIZE,
  projectsSearchDefaults,
  projectsSearchSchema,
} from "@/features/projects/schemas"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/projects")({
  validateSearch: projectsSearchSchema,
  search: { middlewares: [stripSearchParams(projectsSearchDefaults)] },
  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
  loader: async ({ context, deps }) => {
    const { total } = await context.queryClient.query(projectsQuery(deps))
    const last = Math.max(Math.ceil(total / PAGE_SIZE), 1)
    if (deps.page > last) {
      throw redirect({ to: "/projects", search: { ...deps, page: last } })
    }
  },
  head: () => ({ meta: [{ title: m.projects_title() }] }),
  component: Projects,
})

function Projects() {
  return <ProjectsPage search={Route.useLoaderDeps()} />
}
