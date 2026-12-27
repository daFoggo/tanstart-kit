import { ApiError, ConnectionError } from "../errors/api-error"

const unansweredStatuses = new Set([0, 502, 503, 504])

export function isUnanswered(error: unknown) {
  if (!(error instanceof ApiError)) return false
  if (!(error instanceof ConnectionError)) {
    return unansweredStatuses.has(error.status)
  }
  return !error.wasOffline && (error.status === 0 || error.status >= 500)
}

export function failureText(
  error: unknown,
  texts: Record<"offline" | "forbidden" | "unanswered" | "fallback", string>
) {
  if (!(error instanceof ApiError)) return texts.fallback
  if (error instanceof ConnectionError && error.wasOffline) return texts.offline
  if (error.status === 403) return texts.forbidden
  return isUnanswered(error) ? texts.unanswered : texts.fallback
}
