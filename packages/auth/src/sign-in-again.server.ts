import { redirect } from "@tanstack/react-router"
import { wantsPage } from "@workspace/core/errors/error-page"
import { currentRequest } from "@workspace/core/request/log"

import { auth } from "./instance.server"
import { safeReturnTo } from "./return-to"

export function signInAgain() {
  const request = currentRequest.getStore()?.request
  const { pathname = "", search = "" } =
    request && wantsPage(request) ? new URL(request.url) : {}
  const isWrite = request?.method === "POST"
  const path = request?.headers.get("X-Return-To") ?? pathname + search
  return redirect({
    to: "/login",
    search: {
      redirect: path ? safeReturnTo(path) : undefined,
      error: isWrite || auth.hasEnded() ? "ended" : undefined,
    },
  })
}
