import {
  getCookie,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"
import type { Session } from "@workspace/auth/server"
import { api } from "@workspace/core/request/api"

import {
  draftSchema,
  itemSchema,
  itemsPageSize,
  itemsSchema,
  probeSchema,
} from "./schemas"
import type { ItemsSearch, NewItem } from "./schemas"

const DRAFT = "probe-draft"

export function readDraft() {
  setResponseHeader("Cache-Control", "private, no-store")
  return draftSchema.safeParse(getCookie(DRAFT)).data ?? ""
}

export function writeDraft(draft: string) {
  setCookie(DRAFT, draft, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: import.meta.env.PROD,
  })
}

export async function readProbe(session: Session & { accessToken: string }) {
  const profile = await api(session, "/probe", probeSchema)
  return { ...profile, roles: session.user.roles }
}

export function readItems(
  session: { accessToken: string },
  { q, sort, page }: ItemsSearch
) {
  const query = new URLSearchParams({
    q,
    sort,
    page: String(page),
    page_size: itemsPageSize,
  })
  return api(session, `/probe/items?${query.toString()}`, itemsSchema)
}

export function writeItem(session: { accessToken: string }, item: NewItem) {
  return api(session, "/probe/items", itemSchema, {
    method: "POST",
    json: item,
  })
}
