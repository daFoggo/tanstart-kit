import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import { createProject, getProjects } from "./functions"
import { projectsSearchDefaults } from "./schemas"
import type { NewProject, ProjectsSearch } from "./schemas"

export const projectsQuery = (search: ProjectsSearch) =>
  queryOptions({
    queryKey: ["projects", "list", search],
    queryFn: () => getProjects({ data: search }),
  })

export const newestProjectsQuery = projectsQuery(projectsSearchDefaults)

export const createProjectMutation = mutationOptions({
  mutationFn: (project: NewProject) => createProject({ data: project }),
  onSettled: (_data, error, _project, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: ["projects", "list"] }),
})
