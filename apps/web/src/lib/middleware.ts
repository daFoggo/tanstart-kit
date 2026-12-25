import { isRedirect } from "@tanstack/react-router"
import { createMiddleware } from "@tanstack/react-start"
import { getRequest, setResponseHeaders } from "@tanstack/react-start/server"

import { logError, requestIdHeader } from "./log.server"

export const securityMiddleware = createMiddleware().server(
  async ({ next, request }) => {
    setResponseHeaders(new Headers(requestIdHeader()))
    const nonce = btoa(crypto.randomUUID())
    const styles = import.meta.env.DEV ? "'unsafe-inline'" : `'nonce-${nonce}'`
    try {
      const result = await next({ context: { nonce } })
      if (isRedirect(result.response)) return result
      const response = new Response(result.response.body, result.response)
      response.headers.set(
        "Content-Security-Policy",
        `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' ${styles}; style-src-attr 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`
      )
      return { ...result, response }
    } catch (error) {
      throw logError("route", request, error)
    }
  }
)

export const errorMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    try {
      return await next()
    } catch (error) {
      throw logError("function", getRequest(), error)
    }
  }
)
