import { createServerFn } from "@tanstack/react-start"
import { z } from "zod/mini"

import { readCurrentUser, signOutCurrentUser } from "./current-user.server"
import { sessionMiddleware } from "./session"
import { signInAgain } from "./sign-in-again.server"

// open to guests: it tells a guest that nobody is signed in
export const getCurrentUser = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context: { session } }) => readCurrentUser(session))

// open to guests: it sends a guest to the sign-in by itself
export const getSignedInUser = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context: { session } }) => {
    const user = readCurrentUser(session)
    if (!user) throw signInAgain()
    return user
  })

// open to guests: it must work after the session has ended
export const signOut = createServerFn({ method: "POST" })
  .validator(
    z.object({
      returnTo: z.string(),
      locale: z.string().check(z.maxLength(35)),
    })
  )
  .handler(({ data: { returnTo, locale } }) =>
    signOutCurrentUser(returnTo, locale)
  )
