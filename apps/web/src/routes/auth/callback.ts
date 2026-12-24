import { createFileRoute, redirect } from "@tanstack/react-router"

import { auth } from "@/lib/auth.server"
import { logError } from "@/lib/log.server"

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const returnTo = await auth.returnTo()
        try {
          await auth.finish(request.url)
        } catch (error) {
          logError("route", request, error)
          throw redirect({
            to: "/login",
            search: { error: "failed", redirect: returnTo },
          })
        }
        throw redirect({ href: returnTo ?? "/" })
      },
    },
  },
})
