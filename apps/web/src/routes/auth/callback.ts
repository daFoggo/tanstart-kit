import { createFileRoute, redirect } from "@tanstack/react-router"

import { auth } from "@/lib/auth.server"

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const returnTo = await auth.returnTo()
        try {
          await auth.finish(request.url)
        } catch (error) {
          console.error("[auth] could not finish the sign-in", error)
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
