import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { z } from "zod/mini"

import { localizeHref } from "@/paraglide/runtime"
import { getCurrentUser, getSignInOptions, signIn, signOut } from "./functions"
import type { signInSchema } from "./schemas"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: () => getCurrentUser(),
})

export const signInOptionsQuery = queryOptions({
  queryKey: ["auth", "options"],
  queryFn: () => getSignInOptions(),
  staleTime: Infinity,
})

// why: a page load drops everything cached for the previous user
export const signInMutation = (returnTo: string) =>
  mutationOptions({
    mutationFn: (data: z.input<typeof signInSchema>) => signIn({ data }),
    onSuccess: (accepted) => {
      if (accepted) window.location.assign(returnTo)
    },
  })

export const signOutMutation = mutationOptions({
  mutationFn: () => signOut(),
  onSuccess: () => {
    window.location.assign(localizeHref("/login"))
  },
})
