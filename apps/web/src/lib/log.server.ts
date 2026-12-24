import { AsyncLocalStorage } from "node:async_hooks"

import { isNotFound, isRedirect } from "@tanstack/react-router"

export const currentRequest = new AsyncLocalStorage<{
  id: string
  request: Request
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

// why: the message of a SyntaxError quotes the text it could not read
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

// why: Start reports rejected input as a plain Error that holds the JSON list of issues
const isRejectedInput = (error: Error) =>
  error.name === "Error" && /^\[\s*\{/.test(error.message)

// why: Start prints an error without a status by itself, unfiltered
function withStatus(error: Error) {
  if (!("status" in error)) Reflect.set(error, "status", 500)
  return error
}

function describeCause(cause: unknown) {
  if (cause instanceof SyntaxError) return cause.name
  if (cause instanceof Error) return String(cause)
  // why: openid-client puts the provider's answer here, and its description can hold personal data
  const code =
    cause instanceof URLSearchParams
      ? cause.get("error")
      : typeof cause === "object" && cause && Reflect.get(cause, "error")
  return typeof code === "string" ? code : undefined
}

// why: callers throw the returned error, which Start does not print a second time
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
  // why: Start stops the work when the visitor leaves
  if (request.signal.aborted && thrown === request.signal.reason) {
    return withStatus(error)
  }
  // why: a loader rethrows the error of the server function it called
  if (logged.has(error) || isRejectedInput(error)) return error
  logged.add(error)

  writeLine({
    kind,
    method: request.method,
    path: new URL(request.url).pathname,
    ...describeError(error),
    cause: describeCause(error.cause),
    note,
  })
  return withStatus(error)
}

// why: React and packages/auth print an error themselves, without the format and the filter above
export function logConsole() {
  const write = console.error
  console.error = (...values: unknown[]) => {
    const error = values.find((value) => value instanceof Error)
    const request = currentRequest.getStore()?.request
    if (!error || !request) {
      write(...values)
      return
    }
    const text = values.filter((value) => typeof value === "string")
    logError("console", request, error, text.join(" ") || undefined)
  }
}
