import {
  deleteCookie,
  getCookie,
  getCookies,
  getRequest,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"
import { getIronSession } from "iron-session"

import { safeReturnTo } from "./return-to"
import { SESSION_TTL, cookieSessions, storedSessions } from "./sessions.server"
import type { SavedSession, SessionCookie } from "./sessions.server"
import { AuthRejected } from "./types"
import type {
  Credentials,
  PageHints,
  Provider,
  RedirectCheck,
  SessionStore,
  User,
} from "./types"
import { webSessions } from "./web-sessions.server"

type Options = {
  cookieName: string
  secret: string
  appUrl: string
  providers: Record<string, Provider>
  store?: SessionStore | undefined
  webOrigin?: string | undefined
}

export type Session = {
  provider: string
  user: User
  accessToken: string | null
}

type FlowCookie = Partial<{
  provider: string
  check: RedirectCheck
  returnTo: string
}>

const REFRESH_MARGIN = 60_000
const KEYCLOAK_LOGIN_TIMEOUT = 30 * 60
const IRON_SESSION_SKEW = 60
const FLOW_TTL = KEYCLOAK_LOGIN_TIMEOUT + IRON_SESSION_SKEW

const ended = new WeakSet<Request>()
const written = new WeakMap<Request, Map<string, string>>()
function remember(name: string, value: string) {
  const request = getRequest()
  const values = written.get(request) ?? new Map<string, string>()
  written.set(request, values.set(name, value))
}
function clearPersonalCookies() {
  for (const name of Object.keys(getCookies())) {
    // why: deleteCookie throws on a space or a non-ASCII byte in a name, https://github.com/unjs/cookie-es
    if (/^personal-[!-:<>-~]*$/.test(name)) deleteCookie(name, { path: "/" })
  }
}
const cookies = {
  read: (name: string) =>
    written.get(getRequest())?.get(name) ?? getCookie(name),
  write(name: string, value: string, options: Parameters<typeof setCookie>[2]) {
    remember(name, value)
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
  function chooseSessions({ store, webOrigin, secret }: Options) {
    if (store) return storedSessions(openSession, store, secret)
    const inCookie = cookieSessions(openSession)
    return webOrigin
      ? webSessions(inCookie, { webOrigin, cookieName, remember })
      : inCookie
  }
  const sessions = chooseSessions(options)
  async function startSession(session: SavedSession) {
    clearPersonalCookies()
    await sessions.save(session)
  }
  async function endSession() {
    ended.add(getRequest())
    await sessions.clear()
  }
  const openFlow = () => openCookie<FlowCookie>(`${cookieName}-flow`, FLOW_TTL)

  function find(id: string | undefined): Provider | undefined {
    return id !== undefined && Object.hasOwn(options.providers, id)
      ? options.providers[id]
      : undefined
  }

  return {
    async load(): Promise<Session | "unavailable" | null> {
      let saved
      try {
        saved = await sessions.read()
      } catch (error) {
        console.error("[auth] could not read the session", error)
        setResponseHeader("Cache-Control", "private, no-store")
        return "unavailable"
      }
      if (saved === "ended") {
        ended.add(getRequest())
        return null
      }
      if (!saved) return null
      const provider = find(saved.provider)
      if (!provider) {
        ended.add(getRequest())
        console.error(
          "[auth] could not use a session",
          new Error(`This app has no provider "${saved.provider}"`)
        )
        return null
      }
      setResponseHeader("Cache-Control", "private, no-store")

      const { tokens, user } = saved
      const session = {
        provider: saved.provider,
        user: { ...user, roles: user.roles ?? [] },
        accessToken: tokens.accessToken,
      }
      if (tokens.expiresAt - Date.now() > REFRESH_MARGIN) return session
      try {
        const next = await sessions.refresh(provider, saved)
        if (next) return { ...session, accessToken: next.tokens.accessToken }
        ended.add(getRequest())
        return null
      } catch (error) {
        if (error instanceof AuthRejected) {
          await endSession()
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
      await startSession({
        provider: id,
        ...(await provider.signIn(credentials)),
      })
    },

    async start(id: string, returnTo: string, hints: PageHints) {
      const provider = find(id)
      if (provider?.kind !== "redirect") throw new AuthRejected()
      const { url, check } = await provider.start(
        new URL("/auth/callback", options.appUrl).href,
        hints
      )
      const cookie = await openFlow()
      Object.assign(cookie, { provider: id, check, returnTo })
      await cookie.save()
      return url
    },

    async flow() {
      const { provider, returnTo } = await openFlow()
      if (provider === undefined || returnTo === undefined) return undefined
      return { provider, returnTo: safeReturnTo(returnTo) }
    },

    async finish(requestUrl: string) {
      const cookie = await openFlow()
      const { provider: id, check } = cookie
      cookie.destroy()
      const provider = find(id)
      if (!id || !check || provider?.kind !== "redirect") {
        throw new AuthRejected("No sign-in in progress")
      }
      const callback = new URL("/auth/callback", options.appUrl)
      callback.search = new URL(requestUrl).search
      await startSession({
        provider: id,
        ...(await provider.finish(callback, check)),
      })
    },

    async signOut(returnTo: string, hints: PageHints) {
      clearPersonalCookies()
      const session = await sessions.end()
      const provider = find(session?.provider)
      if (!session || !provider) return undefined
      try {
        await provider.signOut?.(session.tokens.refreshToken)
        if (provider.kind !== "redirect") return undefined
        return await provider.signOutUrl?.(
          new URL(safeReturnTo(returnTo), options.appUrl).href,
          hints
        )
      } catch (error) {
        console.error("[auth] sign-out at the provider failed", error)
        return undefined
      }
    },

    clear: endSession,
    hasEnded: () => ended.has(getRequest()),
  }
}

const refuse = async () => {
  throw new AuthRejected("No sign-in is set up")
}

export function guestsOnly(cookieName: string): ReturnType<typeof createAuth> {
  const ourCookie = new RegExp(`^(__Host-)?${cookieName}(\\.|$)`)
  return {
    load: async () => null,
    options: () => [],
    signIn: refuse,
    start: refuse,
    flow: async () => undefined,
    finish: refuse,
    async signOut() {
      clearPersonalCookies()
      return undefined
    },
    clear: async () => {},
    hasEnded: () =>
      Object.keys(getCookies()).some((name) => ourCookie.test(name)),
  }
}
