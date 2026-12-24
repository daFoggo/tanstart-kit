import { createServerFn } from "@tanstack/react-start"

import { requireSession } from "@/lib/session"
import { readProfile } from "./server"

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .handler(({ context }) => readProfile(context.session))
