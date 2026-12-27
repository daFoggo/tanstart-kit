import { createServerFn } from "@tanstack/react-start"
import { requireRole } from "@workspace/auth/session"

import { usersSearchSchema } from "./schemas"
import { readUsers } from "./server"

export const getUsers = createServerFn({ method: "GET" })
  .middleware([requireRole("admin")])
  .validator(usersSearchSchema)
  .handler(({ context, data }) => readUsers(context.session, data))
