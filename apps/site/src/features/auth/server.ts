import { auth } from "@workspace/auth/instance"
import { AuthRejected } from "@workspace/auth/types"
import type { Credentials } from "@workspace/auth/types"

export async function signInWith(provider: string, credentials: Credentials) {
  try {
    await auth.signIn(provider, credentials)
    return true
  } catch (error) {
    if (error instanceof AuthRejected) return false
    throw error
  }
}
