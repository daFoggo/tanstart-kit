import { ApiError, ConnectionError } from "./api-error"

const base = import.meta.env.BASE_URL.replace(/\/$/, "")
const reported = new WeakSet<Error>()
let reportsLeft = 5

export function reportError(thrown: unknown) {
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
  fetch(`${base}/api/browser-errors`, {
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

export function createErrorWatcher() {
  let fromServer: unknown[] | undefined
  return (matches: { error: unknown }[]) => {
    const errors = matches.map(({ error }) => error)
    fromServer ??= errors
    for (const error of errors) {
      if (!fromServer.includes(error)) reportError(error)
    }
  }
}
