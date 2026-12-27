export type User = {
  id: string
  name: string
  email: string | null
  roles: string[]
}

export type Tokens = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  refreshExpiresAt?: number | undefined
}

export type SignedIn = { tokens: Tokens; user: User }

export type Credentials = { email: string; password: string }

export type RedirectCheck = {
  state: string
  nonce: string
  codeVerifier: string
}

export type PageHints = { locale: string; theme: string }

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
  start: (
    redirectUri: string,
    hints: PageHints
  ) => Promise<{ url: string; check: RedirectCheck }>
  finish: (callbackUrl: URL, check: RedirectCheck) => Promise<SignedIn>
  signOutUrl?: (returnTo: string, hints: PageHints) => Promise<string>
}

export type Provider = PasswordProvider | RedirectProvider

export type SessionStore = {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string, ttlSeconds: number) => Promise<void>
  replace: (key: string, value: string, ttlSeconds: number) => Promise<boolean>
  take: (key: string) => Promise<string | null>
  lock: (key: string, ttlSeconds: number) => Promise<string | null>
  unlock: (key: string, owner: string) => Promise<void>
}
