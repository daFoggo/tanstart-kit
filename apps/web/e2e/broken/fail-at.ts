import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequest } from "@tanstack/react-start/server"

const readCookies = createIsomorphicFn()
  .server(() => getRequest().headers.get("Cookie") ?? "")
  .client(() => document.cookie)

export function failAt(place: string) {
  const cookies = readCookies().split("; ")
  if (cookies.includes(`fail=${place}`)) {
    throw new Error(`secret of ${place}`)
  }
  return cookies.includes(`hang=${place}`)
    ? new Promise<never>(() => {})
    : undefined
}
