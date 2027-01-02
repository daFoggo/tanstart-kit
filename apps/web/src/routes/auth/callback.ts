import { createFileRoute, redirect } from "@tanstack/react-router"
import { auth } from "@workspace/auth/instance"
import { logError } from "@workspace/core/request/log"

import { signInFailed } from "@/features/auth/server"

const isExpired = (answer: URLSearchParams) =>
  answer.get("error") === "temporarily_unavailable" &&
  answer.get("error_description") === "authentication_expired"

const restart = (flow: { provider: string; returnTo: string }) =>
  `/auth/start?${new URLSearchParams({ provider: flow.provider, redirect: flow.returnTo }).toString()}`

export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const flow = await auth.flow()
        if (isExpired(new URL(request.url).searchParams)) {
          throw redirect({ href: flow ? restart(flow) : "/" })
        }
        if (!flow) throw signInFailed()
        try {
          await auth.finish(request.url)
        } catch (error) {
          logError("route", request, error)
          throw signInFailed(flow.returnTo)
        }
        throw redirect({ href: flow.returnTo })
      },
    },
  },
})
