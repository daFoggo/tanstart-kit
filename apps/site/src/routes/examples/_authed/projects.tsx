import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"

import { ExamplePage } from "@/features/examples/components/example-page"
import { ProjectList } from "@/features/projects/components/project-list"
import { projectsQuery } from "@/features/projects/queries"
import {
  projectsSearchDefaults,
  projectsSearchSchema,
} from "@/features/projects/schemas"
import { lastPage } from "@/lib/pages"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/projects")({
  validateSearch: projectsSearchSchema,
  search: { middlewares: [stripSearchParams(projectsSearchDefaults)] },
  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
  loader: async ({ context, deps }) => {
    const { total } = await context.queryClient.query(projectsQuery(deps))
    const last = lastPage(total)
    if (deps.page > last) {
      throw redirect({
        to: "/examples/projects",
        search: { ...deps, page: last },
      })
    }
  },
  head: () => ({ meta: [{ title: m.projects_title() }] }),
  component: Projects,
})

function Projects() {
  return (
    <ExamplePage name="projects">
      <ProjectList search={Route.useLoaderDeps()} />
    </ExamplePage>
  )
}
