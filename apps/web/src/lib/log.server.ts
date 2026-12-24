import { isNotFound, isRedirect } from "@tanstack/react-router"

import { ApiError } from "./api.server"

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
  // why: the message of a SyntaxError quotes the text it could not read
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
  kind: "function" | "loader" | "route",
  request: Request,
  thrown: unknown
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

  const { name, cause } = error
  let { message, stack } = error
  if (error instanceof ApiError && error.status < 500) {
    // why: the backend's text for a 4xx can hold personal data, and the stack repeats it
    message = String(error.status)
    stack = undefined
  }
  if (error instanceof SyntaxError) {
    stack = stack?.replace(message, "")
    message = "Could not read the text"
  }
  console.error(
    JSON.stringify({
      time: new Date().toISOString(),
      kind,
      method: request.method,
      path: new URL(request.url).pathname,
      name,
      message,
      stack,
      cause: describeCause(cause),
    })
  )
  return withStatus(error)
}
