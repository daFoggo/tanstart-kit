import { setResponseHeader } from "@tanstack/react-start/server"
import { ApiError } from "@workspace/core/errors/api-error"
import { currentRequest } from "@workspace/core/request/log"
import {
  otherUserHeader,
  shownUserHeader,
} from "@workspace/core/request/server-fn-fetch"

import type { User } from "./types"

export function refuseOtherUser({ id }: User) {
  const { headers } = currentRequest.getStore()?.request ?? {}
  const shown = headers?.get(shownUserHeader) ?? null
  if (shown === null || shown === encodeURIComponent(id)) return
  setResponseHeader(otherUserHeader, "1")
  throw new ApiError(409, { code: "other_user" })
}
