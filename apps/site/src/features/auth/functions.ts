import { createServerFn } from "@tanstack/react-start"

import { signInSchema } from "./schemas"
import { signInWith } from "./server"

// open to guests: signing in is what a guest comes for
export const signIn = createServerFn({ method: "POST" })
  .validator(signInSchema)
  .handler(({ data: { provider, ...credentials } }) =>
    signInWith(provider, credentials)
  )
