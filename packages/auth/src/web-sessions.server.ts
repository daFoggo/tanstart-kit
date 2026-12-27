import {
  appendResponseHeader,
  getRequest,
  getRequestHeader,
} from "@tanstack/react-start/server"

import type { Sessions } from "./sessions.server"

const REFRESH_PATH = "/api/session"
const WEB_TIMEOUT = 25_000

type Options = {
  webOrigin: string
  cookieName: string
  remember: (name: string, value: string) => void
}

async function refreshOnWeb({ webOrigin, cookieName, remember }: Options) {
  const response = await fetch(new URL(REFRESH_PATH, webOrigin), {
    headers: { Cookie: getRequestHeader("cookie") ?? "" },
    redirect: "error",
    signal: AbortSignal.timeout(WEB_TIMEOUT),
  })
  let isChanged = false
  for (const line of response.headers.getSetCookie()) {
    const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? []
    if (name === cookieName || name.startsWith(`${cookieName}.`)) {
      isChanged = true
      remember(name, decodeURIComponent(value))
      appendResponseHeader("Set-Cookie", line)
    }
  }
  if (!isChanged) {
    throw new Error(`Web did not refresh the session: ${response.status}`)
  }
}

export const webSessions = (
  inCookie: Sessions,
  options: Options
): Sessions => ({
  ...inCookie,
  async refresh(provider, seen) {
    const isWebItself = new URL(getRequest().url).pathname === REFRESH_PATH
    if (isWebItself) return inCookie.refresh(provider, seen)
    await refreshOnWeb(options)
    const session = await inCookie.read()
    return session === "ended" ? null : session
  },
})
