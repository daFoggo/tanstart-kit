import { redirect } from "@tanstack/react-router"
import { createMiddleware } from "@tanstack/react-start"

import { ApiError } from "./api.server"
import { auth } from "./auth.server"

/** Runs once per request, from start.ts. It is the only place that refreshes tokens. */
export const sessionMiddleware = createMiddleware().server(async ({ next }) =>
  next({ context: { session: await auth.load() } })
)

/** Add this to every server function that needs a signed-in user. */
export const requireSession = createMiddleware({ type: "function" })
  .middleware([sessionMiddleware])
  .server(async ({ next, context: { session } }) => {
    if (!session) throw redirect({ to: "/login" })
    const { accessToken } = session
    if (accessToken === null) {
      throw new ApiError(503, "The service is unavailable")
    }
    try {
      return await next({ context: { session: { ...session, accessToken } } })
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      await auth.clear()
      throw redirect({ to: "/login" })
    }
  })
