import {
  deleteCookie,
  getCookie,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"

import { displayNameSchema } from "./schemas"

const displayNameCookie = "personal-display-name"

export function readDisplayName(userId?: string) {
  setResponseHeader("Cache-Control", "private, no-store")
  const [owner, name] = (getCookie(displayNameCookie) ?? "").split(/ (.*)/s)
  if (owner !== userId) return null
  const checked = displayNameSchema.safeParse(name)
  return (checked.success && checked.data) || null
}

export function writeDisplayName(userId: string, name: string) {
  if (!name) {
    deleteCookie(displayNameCookie, { path: "/" })
    return
  }
  setCookie(displayNameCookie, `${userId} ${name}`, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: import.meta.env.PROD,
  })
}
