import { createServerFn } from "@tanstack/react-start"

import { requireSession } from "@workspace/auth/session"
import { newProjectSchema, projectsSearchSchema } from "./schemas"
import { readProjects, writeProject } from "./server"

export const getProjects = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(projectsSearchSchema)
  .handler(({ context, data }) => readProjects(context.session, data))

export const createProject = createServerFn({ method: "POST" })
  .middleware([requireSession])
  .validator(newProjectSchema)
  .handler(({ context, data }) => writeProject(context.session, data))
