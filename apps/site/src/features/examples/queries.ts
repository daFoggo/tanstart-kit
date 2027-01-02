import { queryOptions } from "@tanstack/react-query"
import { files } from "virtual:examples"

import type { ExampleName } from "./types"

export const sourcesQuery = (name: ExampleName) =>
  queryOptions({
    queryKey: ["examples", "code", name],
    queryFn: async () => (await files[name]()).sources,
    staleTime: Infinity,
  })
