import { randomUUID } from "node:crypto"
import { once } from "node:events"

import {
  ClientClosedError,
  ClientOfflineError,
  ConnectionTimeoutError,
  createClient,
  DisconnectsClientError,
  ErrorReply,
  SocketClosedUnexpectedlyError,
  SocketTimeoutError,
  TimeoutError,
  TimeoutReadError,
} from "@redis/client"

import { env } from "./env.server"

type Redis = {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string, ttlSeconds: number) => Promise<void>
  replace: (key: string, value: string, ttlSeconds: number) => Promise<boolean>
  take: (key: string) => Promise<string | null>
  lock: (key: string, ttlSeconds: number) => Promise<string | null>
  unlock: (key: string, owner: string) => Promise<void>
  countInMinute: (name: string, minute: number) => Promise<number>
}

const TIMEOUT = 2000
const UNLOCK =
  'if redis.call("GET", KEYS[1]) == ARGV[1] then redis.call("DEL", KEYS[1]) end'

const TIMEOUTS = [
  ConnectionTimeoutError,
  SocketTimeoutError,
  TimeoutError,
  TimeoutReadError,
]
const CLOSED = [
  ClientClosedError,
  ClientOfflineError,
  DisconnectsClientError,
  SocketClosedUnexpectedlyError,
]
const REPLICA_REFUSALS = new Set(["READONLY", "MASTERDOWN"])

function describe(error: unknown) {
  if (!(error instanceof Error)) return "unknown"
  if (TIMEOUTS.some((type) => error instanceof type)) return "timeout"
  if (CLOSED.some((type) => error instanceof type)) return "connection closed"
  if (error instanceof ErrorReply) return error.message.split(" ", 1).join()
  return "code" in error && typeof error.code === "string"
    ? error.code
    : error.name
}

const lasting = (seconds: number) => ({ type: "EX", value: seconds }) as const

function connectTo(url: string, prefix: string): Redis {
  const create = () =>
    createClient({
      url,
      disableOfflineQueue: true,
      socket: { connectTimeout: TIMEOUT, reconnectStrategy: false },
      commandOptions: { timeout: TIMEOUT, rejectInFlight: true },
    }).on("error", () => {})
  type Client = ReturnType<typeof create>

  const close = (client: Client) => {
    if (client.isOpen) client.destroy()
  }

  let current: Promise<Client> | undefined
  async function connect() {
    const client = create()
    try {
      const late = once(AbortSignal.timeout(TIMEOUT), "abort")
      const connected = await Promise.race([client.connect(), late])
      if (connected !== client) throw new ConnectionTimeoutError()
      return client
    } catch (error) {
      close(client)
      current = undefined
      throw error
    }
  }
  function open() {
    current ??= connect()
    return current
  }
  async function attempt<T>(
    command: (client: Client) => Promise<T>,
    { canRepeat = false } = {}
  ): Promise<T> {
    const opened = open()
    const result = await opened.then(command).then(
      (value) => ({ value }),
      (error: unknown) => ({
        reason: describe(error),
        isRefused: error instanceof ErrorReply,
      })
    )
    if ("value" in result) return result.value
    const failure = new Error(`Redis failed: ${result.reason}`)
    const isReplica = REPLICA_REFUSALS.has(result.reason)
    if (result.isRefused && !isReplica) throw failure
    if (current === opened) {
      current = undefined
      await opened.then(close, () => {})
    }
    if (canRepeat && result.reason !== "timeout") return attempt(command)
    throw failure
  }

  const name = (key: string) => `${prefix}${key}`

  return {
    get: (key) =>
      attempt((client) => client.get(name(key)), { canRepeat: true }),
    async set(key, value, ttl) {
      await attempt(
        (client) => client.set(name(key), value, { expiration: lasting(ttl) }),
        { canRepeat: true }
      )
    },
    async replace(key, value, ttl) {
      const answer = await attempt(
        (client) =>
          client.set(name(key), value, {
            condition: "XX",
            expiration: lasting(ttl),
          }),
        { canRepeat: true }
      )
      return answer !== null
    },
    take: (key) => attempt((client) => client.getDel(name(key))),
    async lock(key, ttl) {
      const owner = randomUUID()
      const answer = await attempt((client) =>
        client.set(name(key), owner, {
          condition: "NX",
          expiration: lasting(ttl),
        })
      )
      return answer === null ? null : owner
    },
    async unlock(key, owner) {
      await attempt((client) =>
        client.eval(UNLOCK, { keys: [name(key)], arguments: [owner] })
      )
    },
    async countInMinute(counter, minute) {
      const key = name(`${counter}:${minute}`)
      const [count] = await attempt((client) =>
        client.multi().incr(key).expire(key, 120).execTyped()
      )
      return count
    },
  }
}

export const redis = env.REDIS_URL
  ? connectTo(env.REDIS_URL, `web:${new URL(env.APP_URL).host}:`)
  : undefined
