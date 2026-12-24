import {
  getCookie,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"

import { themeSchema } from "./schemas"
import type { Theme } from "./schemas"

const COOKIE = "theme"

export function readTheme(): Theme {
  setResponseHeader("Cache-Control", "private, no-store")
  // why: the visitor can edit the cookie
  const theme = themeSchema.safeParse(getCookie(COOKIE))
  return theme.success ? theme.data : "system"
}

export function writeTheme(theme: Theme) {
  setCookie(COOKIE, theme, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: import.meta.env.PROD,
  })
}
