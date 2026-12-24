import { createServerFn } from "@tanstack/react-start"

import { requireSession } from "@/lib/session"
import { projectsSearchSchema } from "./schemas"
import { readProjects } from "./server"

export const getProjects = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(projectsSearchSchema)
  .handler(({ context, data }) => readProjects(context.session, data))
