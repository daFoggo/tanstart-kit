import { createFileRoute, redirect } from "@tanstack/react-router"

import { auth } from "@/lib/auth.server"
import { logError } from "@/lib/log.server"

export const Route = createFileRoute("/auth/start")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const query = new URL(request.url).searchParams
        const returnTo = query.get("redirect") ?? undefined
        let href: string
        try {
          href = await auth.start(query.get("provider") ?? "", returnTo ?? "/")
        } catch (error) {
          logError("route", request, error)
          throw redirect({
            to: "/login",
            search: { error: "failed", redirect: returnTo },
          })
        }
        throw redirect({ href })
      },
    },
  },
})
