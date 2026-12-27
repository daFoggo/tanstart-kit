import { createServer } from "node:http"
import { afterAll, beforeAll, expect, test } from "vite-plus/test"

import { fastapi } from "../fastapi.server"
import { AuthRejected } from "../../types"

let reply = { status: 200, body: "" }
let received: unknown
const server = createServer((request, response) => {
  const chunks: Buffer[] = []
  request.on("data", (chunk: Buffer) => chunks.push(chunk))
  request.on("end", () => {
    received = [request.url, JSON.parse(Buffer.concat(chunks).toString())]
    response.writeHead(reply.status).end(reply.body)
  })
})
let provider: ReturnType<typeof fastapi>

beforeAll(async () => {
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve)
  })
  const address = server.address()
  if (address === null || typeof address === "string") throw new Error("port")
  provider = fastapi({
    name: "Staff",
    url: `http://127.0.0.1:${address.port}/api/v1/auth`,
  })
})
afterAll(() => {
  server.close()
})

const tokens = {
  access_token: "access",
  expiration: "2026-12-24T10:30:00.123456+00:00",
  refresh_token: "refresh",
  refresh_expiration: "2026-12-31T10:00:00.123456+00:00",
}
const mapped = {
  accessToken: "access",
  refreshToken: "refresh",
  expiresAt: Date.UTC(2026, 11, 24, 10, 30, 0, 123),
  refreshExpiresAt: Date.UTC(2026, 11, 31, 10, 0, 0, 123),
}
const credentials = { email: "lan@example.test", password: "secret1" }

test("maps a sign-in", async () => {
  const user = { id: "u1", name: "Lan", email: credentials.email, roles: [] }
  reply = {
    status: 200,
    body: JSON.stringify({ ...tokens, user_info: { ...user, avatar_url: "" } }),
  }
  await expect(provider.signIn(credentials)).resolves.toEqual({
    tokens: mapped,
    user,
  })
  expect(received).toEqual(["/api/v1/auth/sign-in", credentials])
})

test.each([
  [["admin"], ["admin"]],
  [undefined, []],
  [null, []],
  [[{ name: "admin" }], []],
])("reads the roles %j as %j", async (roles, expected) => {
  const info = { id: "u1", name: "Lan", email: null, roles }
  reply = {
    status: 200,
    body: JSON.stringify({ ...tokens, user_info: info }),
  }
  const { user } = await provider.signIn(credentials)
  expect(user.roles).toEqual(expected)
})

test("maps a refresh", async () => {
  reply = { status: 200, body: JSON.stringify(tokens) }
  await expect(provider.refresh("old")).resolves.toEqual(mapped)
  expect(received).toEqual(["/api/v1/auth/refresh", { refresh_token: "old" }])
})

test.each([undefined, null, "soon"])(
  "a refresh works with refresh_expiration %j",
  async (refresh_expiration) => {
    const body = JSON.stringify({ ...tokens, refresh_expiration })
    reply = { status: 200, body }
    await expect(provider.refresh("old")).resolves.toEqual({
      ...mapped,
      refreshExpiresAt: undefined,
    })
  }
)

test.each([400, 401, 422])("%d is a rejection", async (status) => {
  reply = { status, body: "{}" }
  await expect(provider.refresh("old")).rejects.toBeInstanceOf(AuthRejected)
  await expect(provider.signIn(credentials)).rejects.toBeInstanceOf(
    AuthRejected
  )
})

test("403 is a rejection at sign-in only", async () => {
  reply = { status: 403, body: "{}" }
  await expect(provider.signIn(credentials)).rejects.toBeInstanceOf(
    AuthRejected
  )
})

test.each([
  [403, "{}"],
  [500, "{}"],
  [200, "not json"],
  [200, "{}"],
])("%d with body %j is an outage", async (status, body) => {
  reply = { status, body }
  const error: unknown = await provider.refresh("old").catch((e: unknown) => e)
  expect(error).toBeInstanceOf(Error)
  expect(error).not.toBeInstanceOf(AuthRejected)
})
