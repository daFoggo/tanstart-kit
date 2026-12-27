import { auth } from "@workspace/auth/instance"
import type { Session } from "@workspace/auth/server"
import { api } from "@workspace/core/request/api"
import type { z } from "zod/mini"

import { profileSchema } from "./schemas"

export const describeAccount = (
  { provider, user }: Session,
  profile: z.output<typeof profileSchema>,
  options: ReturnType<typeof auth.options>
) => ({
  ...profile,
  provider:
    options.find(({ id, kind }) => id === provider && kind === "redirect")
      ?.name ?? null,
  roles: user.roles,
})

export async function readAccount(session: Session & { accessToken: string }) {
  return describeAccount(
    session,
    await api(session, "/users/me", profileSchema),
    auth.options()
  )
}
