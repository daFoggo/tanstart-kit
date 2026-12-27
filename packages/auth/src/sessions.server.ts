import { createHash, randomBytes } from "node:crypto"

import { sealData, unsealData } from "iron-session"
import type { IronSession } from "iron-session"

import { AuthRejected } from "./types"
import type { Provider, SessionStore, Tokens, User } from "./types"

export type SavedSession = {
  provider: string
  tokens: Tokens
  user: Omit<User, "roles"> & Partial<Pick<User, "roles">>
}

export type SessionCookie = Partial<SavedSession & { id: string }>

type OpenCookie = () => Promise<IronSession<SessionCookie>>

export type Sessions = {
  read: () => Promise<SavedSession | "ended" | null>
  refresh: (
    provider: Provider,
    seen: SavedSession
  ) => Promise<SavedSession | null>
  save: (session: SavedSession) => Promise<void>
  end: () => Promise<SavedSession | null>
  clear: () => Promise<void>
}

export const SESSION_TTL = 30 * 24 * 60 * 60
const SHARE_REFRESH = 10_000
const LOCK_TTL = 30
const LOCK_WAIT = 25_000
const LOCK_POLL = 250

const keyOf = (id: string) =>
  `session:${createHash("sha256").update(id).digest("base64url")}`

function lifetimeOf({ expiresAt, refreshExpiresAt = Infinity }: Tokens) {
  const left = Math.max(expiresAt, refreshExpiresAt) - Date.now()
  return Math.min(SESSION_TTL, Math.max(1, Math.ceil(left / 1000)))
}

const lockOf = (id: string) => `lock:${keyOf(id)}`

const sleep = (ms: number) =>
  new Promise((resolve) => {
    // oxlint-disable-next-line no-restricted-globals -- polls a lock that another server holds
    setTimeout(resolve, ms)
  })

function shareRefreshes<T>({ keepsSuccess }: { keepsSuccess: boolean }) {
  const refreshes = new Map<string, { result: Promise<T>; until: number }>()
  return (key: string, start: () => Promise<T>) => {
    const known = refreshes.get(key)
    if (known && Date.now() < known.until) return known.result
    const refresh = { result: start(), until: Infinity }
    refreshes.set(key, refresh)
    const forget = () => {
      if (refreshes.get(key) === refresh) refreshes.delete(key)
    }
    const keep = () => {
      refresh.until = Date.now() + SHARE_REFRESH
      // oxlint-disable-next-line no-restricted-globals -- a lifetime, nothing waits for it
      setTimeout(forget, SHARE_REFRESH)
    }
    refresh.result.then(keepsSuccess ? keep : forget, (error: unknown) => {
      if (error instanceof AuthRejected) forget()
      else keep()
    })
    return refresh.result
  }
}

export function cookieSessions(openCookie: OpenCookie): Sessions {
  const shareRefresh = shareRefreshes<Tokens>({ keepsSuccess: true })

  async function read() {
    const { provider, tokens, user } = await openCookie()
    return provider && tokens && user ? { provider, tokens, user } : null
  }
  async function save(session: SavedSession) {
    const cookie = await openCookie()
    Object.assign(cookie, session, { id: undefined })
    await cookie.save()
  }
  async function clear() {
    const cookie = await openCookie()
    cookie.destroy()
  }

  return {
    read,
    save,
    clear,
    async refresh(provider, seen) {
      const { refreshToken } = seen.tokens
      const tokens = await shareRefresh(refreshToken, () =>
        provider.refresh(refreshToken)
      )
      const session = { ...seen, tokens }
      await save(session)
      return session
    },
    async end() {
      const session = await read()
      await clear()
      return session
    },
  }
}

export function storedSessions(
  openCookie: OpenCookie,
  store: SessionStore,
  password: string
): Sessions {
  const seal = (id: string, { provider, tokens, user }: SavedSession) =>
    sealData({ id, provider, tokens, user }, { password, ttl: SESSION_TTL })
  async function open(id: string, sealed: string | null) {
    if (sealed === null) return null
    const { provider, tokens, user, ...record } =
      await unsealData<SessionCookie>(sealed, { password, ttl: SESSION_TTL })
    return record.id === id && provider && tokens && user
      ? { provider, tokens, user }
      : null
  }
  const load = async (id: string) => open(id, await store.get(keyOf(id)))
  const readId = async () => (await openCookie()).id

  async function saveCookie(id: string) {
    const cookie = await openCookie()
    const none = { provider: undefined, tokens: undefined, user: undefined }
    Object.assign(cookie, none, { id })
    await cookie.save()
  }
  async function drop(id: string) {
    try {
      await store.take(keyOf(id))
    } catch (error) {
      console.error("[auth] could not delete a session", error)
    }
  }

  async function renew(id: string, provider: Provider, session: SavedSession) {
    let tokens: Tokens
    try {
      tokens = await provider.refresh(session.tokens.refreshToken)
    } catch (error) {
      if (!(error instanceof AuthRejected)) throw error
      const latest = await load(id)
      if (latest?.tokens.accessToken === session.tokens.accessToken) throw error
      return latest
    }
    const next = { ...session, tokens }
    if (
      await store.replace(keyOf(id), await seal(id, next), lifetimeOf(tokens))
    ) {
      return next
    }
    try {
      await provider.signOut?.(tokens.refreshToken)
    } catch (error) {
      console.error("[auth] sign-out at the provider failed", error)
    }
    return null
  }

  async function refreshOnce(
    id: string,
    provider: Provider,
    seen: SavedSession
  ) {
    const until = Date.now() + LOCK_WAIT
    while (Date.now() < until) {
      // oxlint-disable-next-line no-await-in-loop -- each try waits for the one before
      const owner = await store.lock(lockOf(id), LOCK_TTL)
      try {
        // oxlint-disable-next-line no-await-in-loop -- each try waits for the one before
        const current = await load(id)
        if (current?.tokens.accessToken !== seen.tokens.accessToken) {
          return current
        }
        // oxlint-disable-next-line no-await-in-loop -- returns, so it runs once
        if (owner !== null) return await renew(id, provider, seen)
      } finally {
        if (owner !== null) {
          // oxlint-disable-next-line no-await-in-loop -- follows a return or an error
          await store.unlock(lockOf(id), owner).catch((error: unknown) => {
            console.error("[auth] could not release a lock", error)
          })
        }
      }
      // oxlint-disable-next-line no-await-in-loop -- the pause between two tries
      await sleep(LOCK_POLL)
    }
    throw new Error("Another instance did not finish its refresh")
  }

  const shareRefresh = shareRefreshes<SavedSession | null>({
    keepsSuccess: false,
  })

  return {
    async read() {
      const id = await readId()
      return id === undefined ? null : ((await load(id)) ?? "ended")
    },
    async refresh(provider, seen) {
      const id = await readId()
      if (id === undefined) return null
      const session = await shareRefresh(
        `${id} ${seen.tokens.accessToken}`,
        () => refreshOnce(id, provider, seen)
      )
      if (session) await saveCookie(id)
      return session
    },
    async save(session) {
      const previous = await readId()
      const id = randomBytes(32).toString("base64url")
      await store.set(
        keyOf(id),
        await seal(id, session),
        lifetimeOf(session.tokens)
      )
      await saveCookie(id)
      if (previous !== undefined) await drop(previous)
    },
    async end() {
      const cookie = await openCookie()
      const { id } = cookie
      const session =
        id === undefined ? null : await open(id, await store.take(keyOf(id)))
      cookie.destroy()
      return session
    },
    async clear() {
      const cookie = await openCookie()
      const { id } = cookie
      cookie.destroy()
      if (id !== undefined) await drop(id)
    },
  }
}
