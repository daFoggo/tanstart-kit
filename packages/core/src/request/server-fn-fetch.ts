import { ConnectionError, answeredByUs } from "../errors/api-error"

export const shownUserHeader = "X-Shown-User"
export const otherUserHeader = "X-Other-User"

const isOurs = ({ headers }: Response) =>
  Object.entries(answeredByUs).every(
    ([name, value]) => headers.get(name) === value
  )

const isJson = ({ headers }: Response) =>
  headers.get("Content-Type")?.startsWith("application/json")

export async function fetchServerFn(
  url: Parameters<typeof fetch>[0],
  init: RequestInit = {}
) {
  const wasOffline = !navigator.onLine
  const headers = new Headers(init.headers)
  headers.set("X-Return-To", location.pathname + location.search)
  const shown = document.querySelector<HTMLElement>("[data-user]")?.dataset.user
  if (shown !== undefined) {
    headers.set(shownUserHeader, encodeURIComponent(shown))
  }
  let response: Response
  try {
    response = await fetch(url, { ...init, headers })
    if (response.headers.has(otherUserHeader)) {
      location.reload()
      return await new Promise<never>(() => {})
    }
    if (isOurs(response)) {
      return isJson(response)
        ? new Response(await response.arrayBuffer(), response)
        : response
    }
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ConnectionError(0, { wasOffline, cause: error })
  }
  throw new ConnectionError(response.status >= 400 ? response.status : 502)
}
