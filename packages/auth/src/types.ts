export type User = {
  id: string
  name: string
  email: string | null
  roles: string[]
}

export type Tokens = {
  accessToken: string
  refreshToken: string
  // why: epoch milliseconds, while backends send seconds or ISO dates
  expiresAt: number
}

export type SignedIn = { tokens: Tokens; user: User }

export type Credentials = { email: string; password: string }

export type RedirectCheck = {
  state: string
  nonce: string
  codeVerifier: string
}

// why: this ends the session, so a provider must throw any other error for an outage
export class AuthRejected extends Error {
  override name = "AuthRejected"
}

type Base = {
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
