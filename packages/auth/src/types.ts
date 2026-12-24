export type User = { id: string; name: string; email: string | null }

export type Tokens = {
  accessToken: string
  refreshToken: string
  /** Epoch milliseconds. */
  expiresAt: number
}

export type SignedIn = { tokens: Tokens; user: User }

export type Credentials = { email: string; password: string }

/** Kept in an encrypted cookie while the user is on the provider's page. */
export type RedirectCheck = {
  state: string
  nonce: string
  codeVerifier: string
}

/**
 * The provider said no for good: wrong password, or a refresh token that is expired
 * or revoked. Throw any other error for an outage, which keeps the session.
 */
export class AuthRejected extends Error {
  override name = "AuthRejected"
}

type Base = {
  /** Shown on the sign-in page. */
  name: string
  refresh: (refreshToken: string) => Promise<Tokens>
  signOut?: (refreshToken: string) => Promise<void>
}

export type PasswordProvider = Base & {
  kind: "password"
  signIn: (credentials: Credentials) => Promise<SignedIn>
}

export type RedirectProvider = Base & {
  kind: "redirect"
  start: (redirectUri: string) => Promise<{ url: string; check: RedirectCheck }>
  finish: (callbackUrl: URL, check: RedirectCheck) => Promise<SignedIn>
}

export type Provider = PasswordProvider | RedirectProvider
