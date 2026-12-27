import { createMiddleware } from "@tanstack/react-start"
import { ApiError } from "@workspace/core/errors/api-error"

import { auth } from "./instance.server"
import { refuseOtherUser } from "./other-user.server"
import { signInAgain } from "./sign-in-again.server"

export const sessionMiddleware = createMiddleware().server(async ({ next }) =>
  next({ context: { session: await auth.load() } })
)

export const optionalUser = createMiddleware({ type: "function" })
  .middleware([sessionMiddleware])
  .server(async ({ next, context: { session } }) => {
    if (session && session !== "unavailable") refuseOtherUser(session.user)
    return next()
  })

export const requireUser = createMiddleware({ type: "function" })
  .middleware([optionalUser])
  .server(async ({ next, context: { session } }) => {
    if (session === "unavailable") throw new ApiError(503)
    if (!session) throw signInAgain()
    return next({ context: { session } })
  })

export const requireSession = createMiddleware({ type: "function" })
  .middleware([requireUser])
  .server(async ({ next, context: { session } }) => {
    const { accessToken } = session
    if (accessToken === null) throw new ApiError(503)
    try {
      return await next({ context: { session: { ...session, accessToken } } })
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error
      await auth.clear()
      throw signInAgain()
    }
  })

export const requireRole = (role: string) =>
  createMiddleware({ type: "function" })
    .middleware([requireSession])
    .server(async ({ next, context: { session } }) => {
      if (!session.user.roles.includes(role)) {
        throw new ApiError(403, { code: "role_required", fields: [role] })
      }
      return next()
    })
