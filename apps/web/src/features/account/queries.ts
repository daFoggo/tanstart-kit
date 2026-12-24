import { queryOptions } from "@tanstack/react-query"

import { getProfile } from "./functions"

export const profileQuery = queryOptions({
  queryKey: ["account", "profile"],
  queryFn: () => getProfile(),
})
