import { api } from "@/lib/api.server"
import { profileSchema } from "./schemas"

export function readProfile(session: { accessToken: string }) {
  return api(session, "/users/me", profileSchema)
}
