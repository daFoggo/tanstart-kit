import { createFileRoute, redirect } from "@tanstack/react-router"

import { signInFailed } from "@/features/auth/server"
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
          throw signInFailed(returnTo)
        }
        throw redirect({ href: returnTo ?? "/" })
      },
    },
  },
})
