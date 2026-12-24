import { queryOptions } from "@tanstack/react-query"

import { getProjects } from "./functions"
import type { ProjectsSearch } from "./schemas"

export const projectsQuery = (search: ProjectsSearch) =>
  queryOptions({
    queryKey: ["projects", "list", search],
    queryFn: () => getProjects({ data: search }),
  })
