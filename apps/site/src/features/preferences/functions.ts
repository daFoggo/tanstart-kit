import { createServerFn } from "@tanstack/react-start"
import { optionalUser, requireUser } from "@workspace/auth/session"

import { displayNameSchema } from "./schemas"
import { readDisplayName, writeDisplayName } from "./server"

// open to guests: it answers a guest with no name
export const getDisplayName = createServerFn({ method: "GET" })
  .middleware([optionalUser])
  .handler(({ context: { session } }) =>
    // why: the name needs no access token, so an outage of the sign-in service must not take the page away, https://tanstack.com/start/latest/docs/framework/react/guide/middleware
    session && session !== "unavailable" ? readDisplayName() : null
  )

export const saveDisplayName = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(displayNameSchema)
  .handler(({ data }) => writeDisplayName(data))
