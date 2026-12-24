import { setResponseHeader } from "@tanstack/react-start/server"
import type { Session } from "@workspace/auth/server"
import { AuthRejected } from "@workspace/auth/types"
import type { Credentials } from "@workspace/auth/types"

import { auth } from "@/lib/auth.server"

export function readUser(session: Session | null) {
  setResponseHeader("Cache-Control", "private, no-store")
  return session?.user ?? null
}

/** False for any rejection: saying which part was wrong reveals who has an account. */
export async function signInWith(provider: string, credentials: Credentials) {
  try {
    await auth.signIn(provider, credentials)
    return true
  } catch (error) {
    if (error instanceof AuthRejected) return false
    throw error
  }
}
