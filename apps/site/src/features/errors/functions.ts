import { createServerFn } from "@tanstack/react-start"
import { requireRole, requireSession } from "@workspace/auth/session"

import { faultSchema, noteSchema } from "./schemas"
import { readFault, writeNote } from "./server"

export const getFault = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(faultSchema)
  .handler(({ context, data }) => readFault(context.session, data))

export const getOwnersOnly = createServerFn({ method: "GET" })
  .middleware([requireRole("owner")])
  .handler(() => ({}))

export const sendNote = createServerFn({ method: "POST" })
  .middleware([requireSession])
  .validator(noteSchema)
  .handler(({ context, data }) => writeNote(context.session, data))
