import {
  getCookie,
  getRequest,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"
import { getIronSession } from "iron-session"

import { safeReturnTo } from "./return-to"
import { AuthRejected } from "./types"
import type {
  Credentials,
  Provider,
  RedirectCheck,
  SignedIn,
  Tokens,
  User,
} from "./types"

type Options = {
  // why: apps on one host share cookies, so each needs its own name
  cookieName: string
  secret: string
  appUrl: string
  providers: Record<string, Provider>
}

// why: accessToken is null while an outage stops the refresh of an expired token
export type Session = {
  provider: string
  user: User
  accessToken: string | null
}

type SessionCookie = Partial<{
  provider: string
  tokens: Tokens
  // why: cookies saved before users had roles are still valid
  user: Omit<User, "roles"> & Partial<Pick<User, "roles">>
}>
type FlowCookie = Partial<{
  provider: string
  check: RedirectCheck
  returnTo: string
}>

const REFRESH_MARGIN = 60_000
const SHARE_REFRESH = 10_000
const SESSION_TTL = 30 * 24 * 60 * 60
const FLOW_TTL = 10 * 60

// why: iron-session expires only the cookies it can read. A session may be written twice in
// one request, in another number of cookies, so reads include what was just written.
const written = new WeakMap<Request, Map<string, string>>()
const cookies = {
  read: (name: string) =>
    written.get(getRequest())?.get(name) ?? getCookie(name),
  write(name: string, value: string, options: Parameters<typeof setCookie>[2]) {
    const request = getRequest()
    const values = written.get(request) ?? new Map<string, string>()
    written.set(request, values.set(name, value))
    setCookie(name, value, options)
  },
}

export function createAuth(options: Options) {
  const secure = options.appUrl.startsWith("https:")
  const cookieName = (secure ? "__Host-" : "") + options.cookieName

  function openCookie<T extends object>(name: string, ttl: number) {
    return getIronSession<T>(cookies, {
      cookieName: name,
      password: options.secret,
      ttl,
      chunk: true,
      cookieOptions: { httpOnly: true, sameSite: "lax", secure, path: "/" },
    })
  }
  const openSession = () => openCookie<SessionCookie>(cookieName, SESSION_TTL)
  const openFlow = () => openCookie<FlowCookie>(`${cookieName}-flow`, FLOW_TTL)

  function find(id: string | undefined): Provider | undefined {
    return id !== undefined && Object.hasOwn(options.providers, id)
      ? options.providers[id]
      : undefined
  }

  // why: requests of one page load carry the same cookie, and a refresh token may work once.
  // shortcut: shared within one process, move to a shared store when a provider allows no reuse
  const refreshes = new Map<string, Promise<Tokens>>()
  function refresh(provider: Provider, token: string) {
    const running = refreshes.get(token)
    if (running) return running
    const started = provider.refresh(token)
    refreshes.set(token, started)
    const forget = () => refreshes.delete(token)
    started.then(() => setTimeout(forget, SHARE_REFRESH), forget)
    return started
  }

  async function saveSession(provider: string, signedIn: SignedIn) {
    const cookie = await openSession()
    Object.assign(cookie, { provider, ...signedIn })
    await cookie.save()
  }

  return {
    async load(): Promise<Session | null> {
      const cookie = await openSession()
      const { provider: id, tokens, user } = cookie
      const provider = find(id)
      if (!id || !provider || !tokens || !user) return null
      setResponseHeader("Cache-Control", "private, no-store")

      const session = {
        provider: id,
        user: { ...user, roles: user.roles ?? [] },
        accessToken: tokens.accessToken,
      }
      if (tokens.expiresAt - Date.now() > REFRESH_MARGIN) return session
      try {
        cookie.tokens = await refresh(provider, tokens.refreshToken)
        await cookie.save()
        return { ...session, accessToken: cookie.tokens.accessToken }
      } catch (error) {
        if (error instanceof AuthRejected) {
          cookie.destroy()
          return null
        }
        console.error("[auth] refresh failed", error)
        return tokens.expiresAt > Date.now()
          ? session
          : { ...session, accessToken: null }
      }
    },

    options: () =>
      Object.entries(options.providers).map(([id, { kind, name }]) => ({
        id,
        kind,
        name,
      })),

    async signIn(id: string, credentials: Credentials) {
      const provider = find(id)
      if (provider?.kind !== "password") throw new AuthRejected()
      await saveSession(id, await provider.signIn(credentials))
    },

    async start(id: string, returnTo: string) {
      const provider = find(id)
      if (provider?.kind !== "redirect") throw new AuthRejected()
      const { url, check } = await provider.start(
        new URL("/auth/callback", options.appUrl).href
      )
      const cookie = await openFlow()
      Object.assign(cookie, { provider: id, check, returnTo })
      await cookie.save()
      return url
    },

    // why: read this before finish(), which drops it
    async returnTo() {
      const { returnTo } = await openFlow()
      return returnTo === undefined ? undefined : safeReturnTo(returnTo)
    },

    async finish(requestUrl: string) {
      const cookie = await openFlow()
      const { provider: id, check } = cookie
      cookie.destroy()
      const provider = find(id)
      if (!id || !check || provider?.kind !== "redirect") {
        throw new AuthRejected("No sign-in in progress")
      }
      // why: behind a proxy the request has another host than the browser used.
      const callback = new URL("/auth/callback", options.appUrl)
      callback.search = new URL(requestUrl).search
      await saveSession(id, await provider.finish(callback, check))
    },

    async signOut() {
      const cookie = await openSession()
      const { provider: id, tokens } = cookie
      cookie.destroy()
      if (!tokens) return
      try {
        await find(id)?.signOut?.(tokens.refreshToken)
      } catch (error) {
        console.error("[auth] sign-out at the provider failed", error)
      }
    },

    // why: for a session the backend already refuses, so the provider is not told
    async clear() {
      const cookie = await openSession()
      cookie.destroy()
    },
  }
}
