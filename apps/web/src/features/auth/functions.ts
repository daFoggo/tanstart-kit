import { createServerFn } from "@tanstack/react-start"

import { auth } from "@/lib/auth.server"
import { sessionMiddleware } from "@/lib/session"
import { signInSchema } from "./schemas"
import { readUser, signInWith } from "./server"

export const getCurrentUser = createServerFn({ method: "GET" })
  .middleware([sessionMiddleware])
  .handler(({ context }) => readUser(context.session))

export const getSignInOptions = createServerFn({ method: "GET" }).handler(() =>
  auth.options()
)

export const signIn = createServerFn({ method: "POST" })
  .validator(signInSchema)
  .handler(({ data: { provider, ...credentials } }) =>
    signInWith(provider, credentials)
  )

export const signOut = createServerFn({ method: "POST" }).handler(() =>
  auth.signOut()
)
