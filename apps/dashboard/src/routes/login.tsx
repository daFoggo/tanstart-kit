import { createFileRoute, redirect } from "@tanstack/react-router"

import { loginSearchSchema, returnAddress } from "@/lib/return-address"
import { getUrlOrigin, localizeHref } from "@/paraglide/runtime"

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: ({ search }) => {
    const back =
      search.redirect === undefined
        ? localizeHref(import.meta.env.BASE_URL)
        : returnAddress(search.redirect)
    const path = localizeHref(
      `/login?${new URLSearchParams({ redirect: back, ...(search.error && { error: search.error }) }).toString()}`
    )
    throw redirect({
      href: new URL(path, getUrlOrigin()).href,
      reloadDocument: true,
      headers: { "Cache-Control": "private, no-store" },
    })
  },
})
