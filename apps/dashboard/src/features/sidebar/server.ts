import { getCookie, setResponseHeader } from "@tanstack/react-start/server"
import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/components/sidebar"

export function readSidebarOpen() {
  setResponseHeader("Cache-Control", "private, no-store")
  return getCookie(SIDEBAR_COOKIE_NAME) !== "false"
}
