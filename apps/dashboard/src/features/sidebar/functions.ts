import { createServerFn } from "@tanstack/react-start"

import { readSidebarOpen } from "./server"

export const getSidebarOpen = createServerFn({ method: "GET" }).handler(() =>
  readSidebarOpen()
)
