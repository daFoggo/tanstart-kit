import { queryOptions } from "@tanstack/react-query"

import { getSidebarOpen } from "./functions"

export const sidebarOpenQuery = queryOptions({
  queryKey: ["sidebar"],
  queryFn: () => getSidebarOpen(),
  staleTime: Infinity,
})
