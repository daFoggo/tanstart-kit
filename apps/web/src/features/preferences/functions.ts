import { createServerFn } from "@tanstack/react-start"

import { displayNameSchema } from "./schemas"
import { readDisplayName, writeDisplayName } from "./server"

export const getDisplayName = createServerFn({ method: "GET" }).handler(() =>
  readDisplayName()
)

export const saveDisplayName = createServerFn({ method: "POST" })
  .validator(displayNameSchema)
  .handler(({ data }) => writeDisplayName(data))
