import { createServerFn } from "@tanstack/react-start"
import { auth } from "@workspace/auth/instance"

import { signInSchema } from "./schemas"
import { signInWith } from "./server"

// open to guests: the sign-in page needs it
export const getSignInOptions = createServerFn({ method: "GET" }).handler(() =>
  auth.options()
)

// open to guests: signing in is what a guest comes for
export const signIn = createServerFn({ method: "POST" })
  .validator(signInSchema)
  .handler(({ data: { provider, ...credentials } }) =>
    signInWith(provider, credentials)
  )
