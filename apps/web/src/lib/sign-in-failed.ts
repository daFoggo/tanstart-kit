import { redirect } from "@tanstack/react-router"
import { safeReturnTo } from "@workspace/auth/return-to"

import {
  extractLocaleFromUrl,
  getUrlOrigin,
  localizeHref,
} from "@/paraglide/runtime"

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
