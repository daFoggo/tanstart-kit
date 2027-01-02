import { createServerFn } from "@tanstack/react-start"
import { requireUser } from "@workspace/auth/session"

import { clearSample } from "./server"

export const resetSample = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(clearSample)
