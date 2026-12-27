import { getCookie } from "@tanstack/react-start/server"
import { SIDEBAR_COOKIE_NAME } from "@workspace/ui/components/sidebar"

export const readSidebarOpen = () => getCookie(SIDEBAR_COOKIE_NAME) !== "false"
