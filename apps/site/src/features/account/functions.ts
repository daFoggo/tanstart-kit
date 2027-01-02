import { createServerFn } from "@tanstack/react-start"

import { requireSession } from "@workspace/auth/session"
import { readAccount } from "./server"

export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .handler(({ context }) => readAccount(context.session))
