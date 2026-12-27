import { setResponseHeader } from "@tanstack/react-start/server"
import { ApiError } from "@workspace/core/errors/api-error"
import { readTheme } from "@workspace/core/theme/server"

import type { Session } from "./auth.server"
import { auth } from "./instance.server"

export function readCurrentUser(session: Session | "unavailable" | null) {
  setResponseHeader("Cache-Control", "private, no-store")
  if (session === "unavailable") throw new ApiError(503)
  return session?.user ?? null
}

export function signOutCurrentUser(returnTo: string, locale: string) {
  return auth.signOut(returnTo, { locale, theme: readTheme() })
}
