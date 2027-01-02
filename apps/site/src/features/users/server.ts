import { api } from "@workspace/core/request/api"

import { PAGE_SIZE } from "@/lib/pages"
import { usersSchema } from "./schemas"
import type { UsersSearch } from "./schemas"

export function readUsers(
  session: { accessToken: string },
  { page }: UsersSearch
) {
  const query = new URLSearchParams({
    page: String(page),
    page_size: String(PAGE_SIZE),
  })
  return api(session, `/users?${query.toString()}`, usersSchema)
}
