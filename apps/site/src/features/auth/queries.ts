import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getSignedInUser } from "@workspace/auth/functions"
import type { User } from "@workspace/auth/types"
import type { z } from "zod/mini"

import { signIn } from "./functions"
import type { signInSchema } from "./schemas"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: async ({ client, queryKey }) => {
    const before = client.getQueryData<User>(queryKey)
    const user = await getSignedInUser()
    if (before && before.id !== user.id) {
      window.location.reload()
      return before
    }
    return user
  },
  refetchOnWindowFocus: "always",
})

export const signInMutation = (returnTo: string) =>
  mutationOptions({
    mutationFn: (data: z.input<typeof signInSchema>) => signIn({ data }),
    onSuccess: (accepted) => {
      if (accepted) window.location.replace(returnTo)
    },
  })
