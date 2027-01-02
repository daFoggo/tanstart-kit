import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getSignedInUser } from "@workspace/auth/functions"
import type { z } from "zod/mini"

import { signIn } from "./functions"
import type { signInSchema } from "./schemas"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: () => getSignedInUser(),
  refetchOnWindowFocus: "always",
})

export const signInMutation = (returnTo: string) =>
  mutationOptions({
    mutationFn: (data: z.input<typeof signInSchema>) => signIn({ data }),
    onSuccess: (accepted) => {
      if (accepted) window.location.replace(returnTo)
    },
  })
