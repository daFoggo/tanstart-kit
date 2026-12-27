import { queryOptions } from "@tanstack/react-query"

import { getUsers } from "./functions"
import type { UsersSearch } from "./schemas"

export const usersQuery = (search: UsersSearch) =>
  queryOptions({
    queryKey: ["users", "list", search],
    queryFn: () => getUsers({ data: search }),
  })
