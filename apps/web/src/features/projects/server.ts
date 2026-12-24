import { api } from "@/lib/api.server"
import { PAGE_SIZE, projectsSchema } from "./schemas"
import type { ProjectsSearch } from "./schemas"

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
