import { api } from "@workspace/core/request/api"
import { PAGE_SIZE } from "@/lib/pages"
import { projectSchema, projectsSchema } from "./schemas"
import type { NewProject, ProjectsSearch } from "./schemas"

export function readProjects(
  session: { accessToken: string },
  { q, sort, page }: ProjectsSearch
) {
  const query = new URLSearchParams({
    q,
    sort,
    page: String(page),
    page_size: String(PAGE_SIZE),
  })
  return api(session, `/projects?${query.toString()}`, projectsSchema)
}

export function writeProject(
  session: { accessToken: string },
  project: NewProject
) {
  return api(session, "/projects", projectSchema, {
    method: "POST",
    json: project,
  })
}
