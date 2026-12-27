import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { getSignedInUser, signOut } from "@workspace/auth/functions"
import type { User } from "@workspace/auth/types"

import { getLocale, localizeHref } from "@/paraglide/runtime"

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

export const signOutMutation = mutationOptions({
  mutationFn: () =>
    signOut({
      data: { returnTo: localizeHref("/login"), locale: getLocale() },
    }),
  onSuccess: (providerPage) => {
    window.location.assign(providerPage ?? localizeHref("/login"))
  },
})
