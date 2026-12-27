import { createServerFn } from "@tanstack/react-start"

import { themeSchema } from "./schemas"
import { readTheme, writeTheme } from "./theme.server"

export const getTheme = createServerFn({ method: "GET" }).handler(() =>
  readTheme()
)

export const saveTheme = createServerFn({ method: "POST" })
  .validator(themeSchema)
  .handler(({ data }) => {
    writeTheme(data)
  })
