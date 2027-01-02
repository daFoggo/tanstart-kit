import { createServerFn } from "@tanstack/react-start"
import {
  optionalUser,
  requireRole,
  requireSession,
  requireUser,
} from "@workspace/auth/session"

import { draftSchema, itemsSearchSchema, newItemSchema } from "./schemas"
import {
  readDraft,
  readItems,
  readProbe,
  writeDraft,
  writeItem,
} from "./server"

export const getProbe = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .handler(({ context }) => readProbe(context.session))

export const getItems = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(itemsSearchSchema)
  .handler(({ context, data }) => readItems(context.session, data))

export const createItem = createServerFn({ method: "POST" })
  .middleware([requireSession])
  .validator(newItemSchema)
  .handler(({ context, data }) => writeItem(context.session, data))

// why: like a setting of the person, it must work while the sign-in service is down, https://tanstack.com/start/latest/docs/framework/react/guide/middleware
export const getDraft = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(({ context: { session } }) =>
    session && session !== "unavailable" ? readDraft() : ""
  )

export const saveDraft = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(draftSchema)
  .handler(({ data }) => writeDraft(data))

export const getProbeAdmin = createServerFn({ method: "GET" })
  .middleware([requireRole("admin")])
  .handler(() => "Only an admin sees this.")
