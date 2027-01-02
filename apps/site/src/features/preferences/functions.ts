import { createServerFn } from "@tanstack/react-start"
import { optionalUser, requireUser } from "@workspace/auth/session"

import { displayNameSchema } from "./schemas"
import { readDisplayName, writeDisplayName } from "./server"

// open to guests: it answers a guest with no name
export const getDisplayName = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(({ context: { session } }) =>
    // why: the name needs no access token, so an outage of the sign-in service must not take the page away, https://tanstack.com/start/latest/docs/framework/react/guide/middleware
    readDisplayName(
      session && session !== "unavailable" ? session.user.id : undefined
    )
  )

export const saveDisplayName = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(displayNameSchema)
  .handler(({ context: { session }, data }) =>
    writeDisplayName(session.user.id, data)
  )
