import { redirect } from "@tanstack/react-router"
import { auth } from "@workspace/auth/instance"
import { safeReturnTo } from "@workspace/auth/return-to"
import { AuthRejected } from "@workspace/auth/types"
import type { Credentials } from "@workspace/auth/types"

import {
  baseLocale,
  extractLocaleFromUrl,
  getUrlOrigin,
  localizeHref,
} from "@/paraglide/runtime"

export async function signInWith(provider: string, credentials: Credentials) {
  try {
    await auth.signIn(provider, credentials)
    return true
  } catch (error) {
    if (error instanceof AuthRejected) return false
    throw error
  }
}

export const returnLocale = (path: string) =>
  extractLocaleFromUrl(new URL(safeReturnTo(path), getUrlOrigin())) ??
  baseLocale

export function signInFailed(returnTo?: string) {
  const search = new URLSearchParams({ error: "failed" })
  const path = returnTo === undefined ? "/" : safeReturnTo(returnTo)
  if (returnTo !== undefined) search.set("redirect", path)
  return redirect({
    href: localizeHref(`/login?${search.toString()}`, {
      locale: returnLocale(path),
    }),
  })
}
