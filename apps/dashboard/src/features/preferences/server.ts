import { displayNameCookie } from "@workspace/auth/personal-cookies"
import {
  deleteCookie,
  getCookie,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"

import { displayNameSchema } from "./schemas"

export function readDisplayName() {
  setResponseHeader("Cache-Control", "private, no-store")
  const name = displayNameSchema.safeParse(getCookie(displayNameCookie))
  return (name.success && name.data) || null
}

export function writeDisplayName(name: string) {
  if (!name) {
    deleteCookie(displayNameCookie, { path: "/" })
    return
  }
  setCookie(displayNameCookie, name, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: import.meta.env.PROD,
  })
}
