import { ApiError, ConnectionError } from "./api-error"

export function createErrorReporter(endpoint = "/api/browser-errors") {
  const reported = new WeakSet<Error>()
  let reportsLeft = 5

  return function reportError(thrown: unknown) {
    if (!(thrown instanceof Error)) return
    const isKnown =
      thrown instanceof ConnectionError
        ? thrown.wasOffline
        : thrown instanceof ApiError
    if (isKnown) return
    if (reportsLeft === 0 || reported.has(thrown)) return
    reported.add(thrown)
    reportsLeft -= 1
    const { name, message, stack = "" } = thrown
    fetch(endpoint, {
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
}

export const reportError = createErrorReporter()

export function createErrorWatcher(report = reportError) {
  let fromServer: unknown[] | undefined
  return (matches: { error: unknown }[]) => {
    const errors = matches.map(({ error }) => error)
    fromServer ??= errors
    for (const error of errors) {
      if (!fromServer.includes(error)) report(error)
    }
  }
}
