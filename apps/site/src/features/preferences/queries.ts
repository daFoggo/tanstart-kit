import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import { getDisplayName, saveDisplayName } from "./functions"

export const displayNameQuery = queryOptions({
  queryKey: ["preferences", "display-name"],
  queryFn: () => getDisplayName(),
})

export const saveDisplayNameMutation = mutationOptions({
  mutationFn: (name: string) => saveDisplayName({ data: name }),
  onSettled: (_data, error, _name, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: displayNameQuery.queryKey }),
})
