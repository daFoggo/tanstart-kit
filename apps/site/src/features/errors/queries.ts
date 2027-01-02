import { mutationOptions, queryOptions } from "@tanstack/react-query"

import { getFault, getOwnersOnly, sendNote } from "./functions"
import type { Fault, Note } from "./schemas"

export const faultQuery = (fault: Fault) =>
  queryOptions({
    queryKey: ["errors", fault],
    queryFn: () =>
      fault === "no-access" ? getOwnersOnly() : getFault({ data: fault }),
    staleTime: 0,
  })

export const sendNoteMutation = mutationOptions({
  mutationFn: (note: Note) => sendNote({ data: note }),
})
