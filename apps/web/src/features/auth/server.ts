import { redirect } from "@tanstack/react-router"
import { setResponseHeader } from "@tanstack/react-start/server"
import { safeReturnTo } from "@workspace/auth/return-to"
import type { Session } from "@workspace/auth/server"
import { AuthRejected } from "@workspace/auth/types"
import type { Credentials } from "@workspace/auth/types"

import { auth } from "@/lib/auth.server"
import {
  extractLocaleFromUrl,
  getUrlOrigin,
  localizeHref,
} from "@/paraglide/runtime"

export function readUser(session: Session | null) {
  setResponseHeader("Cache-Control", "private, no-store")
  return session?.user ?? null
}

// why: one answer for every rejection, or it reveals who has an account
export async function signInWith(provider: string, credentials: Credentials) {
  try {
    await auth.signIn(provider, credentials)
    return true
  } catch (error) {
    if (error instanceof AuthRejected) return false
    throw error
  }
}

// why: the /auth URLs have no language, so it comes from the page the visitor left
export function signInFailed(returnTo?: string) {
  const search = new URLSearchParams({ error: "failed" })
  const path = returnTo === undefined ? "/" : safeReturnTo(returnTo)
  if (returnTo !== undefined) search.set("redirect", path)
  const locale = extractLocaleFromUrl(new URL(path, getUrlOrigin()))
  return redirect({
    href: localizeHref(`/login?${search.toString()}`, { locale }),
  })
}
