import { createSerializationAdapter, isRedirect } from "@tanstack/react-router"
import { createIsomorphicFn, createMiddleware } from "@tanstack/react-start"
import { getRequest, setResponseHeaders } from "@tanstack/react-start/server"

import {
  ApiError,
  answeredByUs,
  isRejectedInput,
  readRequestId,
} from "../errors/api-error"
import { currentRequest, logError, requestIdHeader } from "./log.server"

const logUnseen = createIsomorphicFn().server((error: Error) => {
  const request = currentRequest.getStore()?.request
  if (request) logError("loader", request, error)
})

export const errorAdapter = createSerializationAdapter({
  key: "error",
  test: (value): value is Error =>
    value instanceof Error && !isRejectedInput(value),
  toSerializable: (error) => {
    logUnseen(error)
    const { status, code, fields } =
      error instanceof ApiError ? error : new ApiError(500)
    return { status, code, fields, requestId: readRequestId(error) }
  },
  fromSerializable: ({ status, ...details }) => new ApiError(status, details),
})

export const securityMiddleware = createMiddleware().server(
  async ({ next, request }) => {
    setResponseHeaders(new Headers({ ...requestIdHeader(), ...answeredByUs }))
    const nonce = btoa(crypto.randomUUID())
    const styles = import.meta.env.DEV ? "'unsafe-inline'" : `'nonce-${nonce}'`
    try {
      const result = await next({ context: { nonce } })
      if (isRedirect(result.response)) return result
      if (result.response.headers.has("Content-Security-Policy")) return result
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
