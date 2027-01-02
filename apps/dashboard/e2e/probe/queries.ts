import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import {
  createItem,
  getDraft,
  getItems,
  getProbe,
  getProbeAdmin,
  saveDraft,
} from "./functions"
import type { ItemsSearch, NewItem } from "./schemas"

export const probeQuery = queryOptions({
  queryKey: ["probe"],
  queryFn: () => getProbe(),
})

export const itemsQuery = (search: ItemsSearch) =>
  queryOptions({
    queryKey: ["probe", "items", search],
    queryFn: () => getItems({ data: search }),
  })

export const draftQuery = queryOptions({
  queryKey: ["probe", "draft"],
  queryFn: () => getDraft(),
})

export const probeAdminQuery = queryOptions({
  queryKey: ["probe", "admin"],
  queryFn: () => getProbeAdmin(),
})

export const createItemMutation = mutationOptions({
  mutationFn: (item: NewItem) => createItem({ data: item }),
  onSettled: (_data, error, _item, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: ["probe", "items"] }),
})

export const saveDraftMutation = mutationOptions({
  mutationFn: (draft: string) => saveDraft({ data: draft }),
  onSettled: (_data, error, _draft, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: draftQuery.queryKey }),
})
