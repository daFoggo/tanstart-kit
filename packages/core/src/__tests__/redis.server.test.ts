import { once } from "node:events"
import { createServer } from "node:net"
import type { Socket } from "node:net"
import { afterEach, beforeAll, expect, test, vi } from "vite-plus/test"

const env = vi.hoisted(() => ({
  APP_URL: "https://app.test",
  REDIS_URL: "",
}))
vi.mock("../env.server", () => ({ env }))

const cleanups: Array<() => Promise<void>> = []

async function startFakeRedis() {
  const values = new Map<string, string>()
  const sockets = new Set<Socket>()
  const refusals = new Map<string, string>()
  let isSilent = false
  let connections = 0
  let onData: (() => void) | undefined

  function answer([name = "", key = "", value = "", ...flags]: string[]) {
    const refusal = refusals.get(name.toUpperCase())
    if (refusal) return refusal
    const stored = values.get(key)
    const text = stored === undefined ? "$-1" : `$${stored.length}\r\n${stored}`
    switch (name.toUpperCase()) {
      case "GET":
        return text
      case "GETDEL":
        values.delete(key)
        return text
      case "SET":
        if (flags.includes("XX") && stored === undefined) return "$-1"
        if (flags.includes("NX") && stored !== undefined) return "$-1"
        values.set(key, value)
        return "+OK"
      case "HELLO":
        return "%1\r\n$5\r\nproto\r\n:3"
      default:
        return "+OK"
    }
  }

  const server = createServer((socket) => {
    connections += 1
    sockets.add(socket)
    socket.on("close", () => sockets.delete(socket))
    socket.on("error", () => {})
    socket.on("data", (data) => {
      onData?.()
      onData = undefined
      if (isSilent) return
      for (const command of data
        .toString()
        .split(/^\*\d+\r\n/m)
        .slice(1)) {
        const words = command
          .split("\r\n")
          .filter((_, index) => index % 2 === 1)
        socket.write(`${answer(words)}\r\n`)
      }
    })
  })

  async function dropConnections() {
    await Promise.all(
      [...sockets].map((socket) => {
        const closed = once(socket, "close")
        socket.destroy()
        return closed
      })
    )
  }

  async function close() {
    await dropConnections()
    const closed = once(server, "close")
    server.close()
    await closed
  }

  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  const address = server.address()
  if (typeof address !== "object" || !address) throw new Error("no port")

  cleanups.push(close)
  return {
    url: `redis://127.0.0.1:${address.port}`,
    refusals,
    get connections() {
      return connections
    },
    setSilent(silent: boolean) {
      isSilent = silent
    },
    nextData: () =>
      new Promise<void>((resolve) => {
        onData = resolve
      }),
    dropConnections,
  }
}

async function load(url: string) {
  vi.resetModules()
  env.REDIS_URL = url
  const { redis } = await import("../redis.server")
  if (!redis) throw new Error("Redis is off")
  return redis
}

beforeAll(async () => {
  await import("../redis.server")
})

afterEach(async () => {
  vi.useRealTimers()
  await Promise.all(cleanups.splice(0).map((close) => close()))
})

test("reads and writes work after Redis closed the connection", async () => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  await redis.set("a", "1", 30)
  await fake.dropConnections()
  await redis.set("a", "2", 30)
  await fake.dropConnections()
  await expect(redis.replace("a", "3", 30)).resolves.toBe(true)
  await fake.dropConnections()
  await expect(redis.get("a")).resolves.toBe("3")
})

test("a replace that is tried again does not bring back a deleted key", async () => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  await redis.set("a", "1", 30)
  await redis.take("a")
  await fake.dropConnections()
  await expect(redis.replace("a", "2", 30)).resolves.toBe(false)
  await expect(redis.get("a")).resolves.toBeNull()
})

test("gives up once, after 2 seconds, when Redis does not answer", async () => {
  const fake = await startFakeRedis()
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] })
  const redis = await load(fake.url)
  await redis.get("a")
  fake.setSilent(true)

  const arrived = fake.nextData()
  let settled = false
  const pending = redis.get("a").then(
    (value) => {
      settled = true
      return value
    },
    (error: unknown) => {
      settled = true
      return error
    }
  )
  await arrived

  await vi.advanceTimersByTimeAsync(1999)
  expect(settled).toBe(false)

  await vi.advanceTimersByTimeAsync(1)
  expect(settled).toBe(true)
  expect(await pending).toEqual(new Error("Redis failed: timeout"))
  expect(fake.connections).toBe(1)

  vi.useRealTimers()
  fake.setSilent(false)
  await expect(redis.get("a")).resolves.toBeNull()
  expect(fake.connections).toBe(2)
})

test("an error does not say where Redis is", async () => {
  const redis = await load("redis://user:secret-password@127.0.0.1:1")
  const error: unknown = await redis.get("a").catch((thrown: unknown) => thrown)
  expect(error).toMatchObject({ message: "Redis failed: ECONNREFUSED" })
  expect(error).not.toHaveProperty("cause")
})

test("a refused command gives only the code of the refusal", async () => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  await redis.get("a")
  fake.refusals.set("GETDEL", "-NOPERM User web has no permissions to run it")
  await expect(redis.take("a")).rejects.toThrow(/^Redis failed: NOPERM$/)
})

test("a refused write leaves the connection to the other requests", async () => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  await redis.get("a")
  const before = fake.connections
  fake.refusals.set("SET", "-OOM command not allowed when used memory is full")
  const [write, read] = await Promise.allSettled([
    redis.set("a", "1", 30),
    redis.get("a"),
  ])
  expect(write).toMatchObject({ reason: { message: "Redis failed: OOM" } })
  expect(read).toEqual({ status: "fulfilled", value: null })
  await redis.get("a")
  expect(fake.connections).toBe(before)
})

test("connects again after Redis refused the sign-in", async () => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  fake.refusals.set("HELLO", "-WRONGPASS invalid username-password pair")
  await expect(redis.get("a")).rejects.toThrow(/^Redis failed: WRONGPASS$/)
  fake.refusals.clear()
  await expect(redis.get("a")).resolves.toBeNull()
})

test.each([
  "-READONLY You can't write against a read only replica.",
  "-MASTERDOWN Link with MASTER is down",
])("connects again when the server became a replica: %s", async (refusal) => {
  const fake = await startFakeRedis()
  const redis = await load(fake.url)
  await redis.get("a")
  const before = fake.connections
  fake.refusals.set("SET", refusal)
  await expect(redis.set("a", "1", 30)).rejects.toThrow(/READONLY$|MASTERDOWN$/)
  expect(fake.connections).toBe(before + 1)
})
