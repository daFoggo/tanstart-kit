import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { getDisplayName, saveDisplayName } from "./functions"

export const displayNameQuery = queryOptions({
  queryKey: ["preferences", "display-name"],
  queryFn: () => getDisplayName(),
})

export const saveDisplayNameMutation = mutationOptions({
  mutationFn: (name: string) => saveDisplayName({ data: name }),
  // why: the returned promise keeps the mutation pending until the new name arrives
  onSuccess: (_data, _name, _onMutateResult, { client }) =>
    client.invalidateQueries({ queryKey: displayNameQuery.queryKey }),
})
