import { ApiError } from "./api-error"

const reported = new WeakSet<Error>()
let reportsLeft = 5

export function reportError(thrown: unknown) {
  // why: the server already wrote an ApiError to its log
  if (!(thrown instanceof Error) || thrown instanceof ApiError) return
  if (reportsLeft === 0 || reported.has(thrown)) return
  reported.add(thrown)
  reportsLeft -= 1
  const { name, message, stack = "" } = thrown
  fetch("/api/browser-errors", {
    method: "POST",
    keepalive: true,
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: name.slice(0, 100),
      message: message.slice(0, 500),
      stack: stack.slice(0, 4000),
      path: location.pathname.slice(0, 500),
    }),
  }).catch(() => {})
}

// why: our router patch shows the error of a loader without a throw, so React never reports it
export function createErrorWatcher() {
  let fromServer: unknown[] | undefined
  return (matches: { error: unknown }[]) => {
    const errors = matches.map(({ error }) => error)
    // why: the server wrote the errors of the first page to its log
    fromServer ??= errors
    for (const error of errors) {
      if (!fromServer.includes(error)) reportError(error)
    }
  }
}
