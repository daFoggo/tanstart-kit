import { createServerFn } from "@tanstack/react-start"

import { themeSchema } from "./schemas"
import { readTheme, writeTheme } from "./theme.server"

// open to guests: it reads a setting of this browser
export const getTheme = createServerFn({ method: "GET" }).handler(() =>
  readTheme()
)

// open to guests: it writes a setting of this browser
export const saveTheme = createServerFn({ method: "POST" })
  .validator(themeSchema)
  .handler(({ data }) => {
    writeTheme(data)
  })
