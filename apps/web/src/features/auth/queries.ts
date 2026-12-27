import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getCurrentUser, signOut } from "@workspace/auth/functions"
import type { z } from "zod/mini"

import { getLocale, localizeHref } from "@/paraglide/runtime"
import { getSignInOptions, signIn } from "./functions"
import type { signInSchema } from "./schemas"

export const currentUserQuery = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: () => getCurrentUser(),
  refetchOnWindowFocus: "always",
})

export const signInOptionsQuery = queryOptions({
  queryKey: ["auth", "options"],
  queryFn: () => getSignInOptions(),
  staleTime: Infinity,
})

export const signInMutation = (returnTo: string) =>
  mutationOptions({
    mutationFn: (data: z.input<typeof signInSchema>) => signIn({ data }),
    onSuccess: (accepted) => {
      if (accepted) window.location.replace(returnTo)
    },
  })

export const signOutMutation = mutationOptions({
  mutationFn: () =>
    signOut({
      data: { returnTo: localizeHref("/login"), locale: getLocale() },
    }),
  onSuccess: (providerPage) => {
    window.location.assign(providerPage ?? localizeHref("/login"))
  },
})
