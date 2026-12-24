import { redirect } from "@tanstack/react-router"
import { createMiddleware } from "@tanstack/react-start"

import { ApiError } from "./api.server"
import { auth } from "./auth.server"
import { ForbiddenError } from "./forbidden"

// why: Start runs this once per request, so the token refreshes once
export const sessionMiddleware = createMiddleware().server(async ({ next }) =>
  next({ context: { session: await auth.load() } })
)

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

export const requireRole = (role: string) =>
  createMiddleware({ type: "function" })
    .middleware([requireSession])
    .server(async ({ next, context: { session } }) => {
      if (!session.user.roles.includes(role)) throw new ForbiddenError()
      return next()
    })
