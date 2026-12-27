import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { getTheme, saveTheme } from "./functions"
import type { Theme } from "./schemas"

export const themeQuery = queryOptions({
  queryKey: ["theme"],
  queryFn: () => getTheme(),
})

const saveKey = ["theme", "save"]

export const saveThemeMutation = mutationOptions({
  mutationKey: saveKey,
  mutationFn: (theme: Theme) => saveTheme({ data: theme }),
  scope: { id: "theme" },
  onMutate: async (theme, { client }) => {
    await client.cancelQueries({ queryKey: themeQuery.queryKey })
    const previous = client.getQueryData(themeQuery.queryKey)
    client.setQueryData(themeQuery.queryKey, theme)
    return previous
  },
  onError: (_error, _theme, previous, { client }) => {
    client.setQueryData(themeQuery.queryKey, previous)
  },
  onSettled: async (_data, _error, _theme, _result, { client }) => {
    if (client.isMutating({ mutationKey: saveKey }) > 1) return
    await client.invalidateQueries({ queryKey: themeQuery.queryKey })
  },
})
