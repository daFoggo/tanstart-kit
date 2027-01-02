import { createServerFn } from "@tanstack/react-start"

import { readSidebarOpen } from "./server"

// open to guests: it reads a setting of this browser
export const getSidebarOpen = createServerFn({ method: "GET" }).handler(() =>
  readSidebarOpen()
)
