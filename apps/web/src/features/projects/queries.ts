import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { createProject, getProjects } from "./functions"
import type { NewProject, ProjectsSearch } from "./schemas"

export const projectsQuery = (search: ProjectsSearch) =>
  queryOptions({
    queryKey: ["projects", "list", search],
    queryFn: () => getProjects({ data: search }),
  })

export const createProjectMutation = mutationOptions({
  mutationFn: (project: NewProject) => createProject({ data: project }),
  onSuccess: (_data, _project, _onMutateResult, { client }) =>
    client.invalidateQueries({ queryKey: ["projects", "list"] }),
})
