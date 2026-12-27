import { queryOptions } from "@tanstack/react-query"

import { getAccount } from "./functions"

export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: () => getAccount(),
})
