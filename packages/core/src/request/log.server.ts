import { AsyncLocalStorage } from "node:async_hooks"

import { isNotFound, isRedirect } from "@tanstack/react-router"

import { ApiError, isRejectedInput } from "../errors/api-error"

export const currentRequest = new AsyncLocalStorage<{
  id: string
  request: Request
  renderFailed?: boolean
}>()

export function requestIdHeader(): Record<string, string> {
  const id = currentRequest.getStore()?.id
  return id === undefined ? {} : { "X-Request-Id": id }
}

export function writeLine(line: { kind: string } & Record<string, unknown>) {
  console.error(
    JSON.stringify({
      time: new Date().toISOString(),
      requestId: currentRequest.getStore()?.id,
      ...line,
    })
  )
}

export function describeError({
  name,
  message,
  stack,
}: Pick<Error, "name" | "message" | "stack">) {
  return name === "SyntaxError"
    ? {
        name,
        message: "Could not read the text",
        stack: stack?.replace(message, ""),
      }
    : { name, message, stack }
}

const logged = new WeakSet<Error>()

function withStatus(error: Error) {
  if (!("status" in error)) Reflect.set(error, "status", 500)
  return error
}

function describeCause(cause: unknown): string | undefined {
  if (cause instanceof SyntaxError) return cause.name
  if (cause instanceof Error) return String(cause)
  if (typeof cause === "object" && cause) {
    const nested: unknown = Reflect.get(cause, "cause")
    if (nested instanceof SyntaxError) return nested.name
    if (nested instanceof Error) return String(nested)
  }
  const code =
    cause instanceof URLSearchParams
      ? cause.get("error")
      : typeof cause === "object" && cause && Reflect.get(cause, "error")
  return typeof code === "string" ? code : undefined
}

function findLogged(error: Error) {
  const nested: unknown =
    typeof error.cause === "object" &&
    error.cause &&
    Reflect.get(error.cause, "cause")
  return [error, error.cause, nested].find(
    (value) => value instanceof Error && logged.has(value)
  )
}

export function logError(
  kind: "function" | "loader" | "route" | "console",
  request: Request,
  thrown: unknown,
  note?: string
): unknown {
  if (thrown instanceof Response || isRedirect(thrown) || isNotFound(thrown)) {
    return thrown
  }
  const error = thrown instanceof Error ? thrown : new Error(String(thrown))
  if (request.signal.aborted && thrown === request.signal.reason) {
    return withStatus(error)
  }
  const known = findLogged(error)
  if (known instanceof Error && known !== error) {
    Reflect.set(error, "requestId", Reflect.get(known, "requestId"))
    return withStatus(error)
  }
  if (known || isRejectedInput(error)) return error
  logged.add(error)

  const status: unknown = Reflect.get(error, "status")
  const answers500 = kind === "function" || kind === "loader"
  writeLine({
    kind,
    method: request.method,
    path: new URL(request.url).pathname,
    status: typeof status === "number" ? status : answers500 ? 500 : undefined,
    ...describeError(error),
    cause: describeCause(error.cause),
    backend: error instanceof ApiError ? error.backend : undefined,
    note,
  })
  Reflect.set(error, "requestId", currentRequest.getStore()?.id)
  return withStatus(error)
}

export function logConsole() {
  const write = console.error
  console.error = (...values: unknown[]) => {
    const error = values.find((value) => value instanceof Error)
    const current = currentRequest.getStore()
    if (!error || !current) {
      write(...values)
      return
    }
    const text = values.filter((value) => typeof value === "string").join(" ")
    if (text.startsWith("Error in renderTo")) current.renderFailed = true
    logError("console", current.request, error, text || undefined)
  }
}
