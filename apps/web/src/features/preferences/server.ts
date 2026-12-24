import {
  getCookie,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"

import { displayNameSchema } from "./schemas"

const COOKIE = "display-name"

export function readDisplayName() {
  setResponseHeader("Cache-Control", "private, no-store")
  // The visitor can edit the cookie, so validate it like any other input.
  const name = displayNameSchema.safeParse(getCookie(COOKIE))
  return name.success ? name.data : "Guest"
}

export function writeDisplayName(name: string) {
  setCookie(COOKIE, name, {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: import.meta.env.PROD,
  })
}
