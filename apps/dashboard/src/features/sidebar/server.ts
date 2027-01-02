import { getCookie, setResponseHeader } from "@tanstack/react-start/server"

export function readSidebarOpen() {
  setResponseHeader("Cache-Control", "private, no-store")
  return getCookie("sidebar_state") !== "false"
}
