import { createFileRoute, redirect } from "@tanstack/react-router"
import { auth } from "@workspace/auth/instance"
import { AuthRejected } from "@workspace/auth/types"
import { logError } from "@workspace/core/request/log"
import { readTheme } from "@workspace/core/theme/server"

import { returnLocale, signInFailed } from "@/features/auth/server"

export const Route = createFileRoute("/auth/start")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const query = new URL(request.url).searchParams
        const returnTo = query.get("redirect") ?? undefined
        let href: string
        try {
          href = await auth.start(
            query.get("provider") ?? "",
            returnTo ?? "/",
            {
              locale: returnLocale(returnTo ?? "/"),
              theme: readTheme(),
            }
          )
        } catch (error) {
          if (!(error instanceof AuthRejected)) {
            logError("route", request, error)
          }
          throw signInFailed(returnTo)
        }
        throw redirect({ href })
      },
    },
  },
})
