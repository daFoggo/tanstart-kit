// A stand-in for the backend: `pnpm --filter web dev:api`, and the e2e tests.
// Any email signs in with the password "password". These have a special behavior:
//   short@example.test    access tokens are about to expire, so each request refreshes
//   revoked@example.test  as above, and the refresh is refused
//   growing@example.test  as short@, and each refresh returns a token 3000 characters longer
//   blocked@example.test  the API refuses the access token
import { randomUUID } from "node:crypto"
import { createServer } from "node:http"
import type { IncomingMessage, ServerResponse } from "node:http"

type Account = { id: string; name: string; email: string | null }

const port = Number(process.env.FAKE_BACKEND_PORT ?? 4100)
const issuer = process.env.KEYCLOAK_ISSUER
const access = new Map<string, Account>()
const refresh = new Map<string, Account>()
const sizes = new Map<string, number>()

const after = (seconds: number) =>
  new Date(Date.now() + seconds * 1000).toISOString()

function issue(account: Account, padding = "") {
  const seconds = /^(short|revoked|growing)@/.test(account.email ?? "")
    ? 30
    : 1800
  const tokens = {
    access_token: `fake-access-${randomUUID()}${padding}`,
    refresh_token: `fake-refresh-${randomUUID()}`,
  }
  sizes.set(tokens.refresh_token, padding.length)
  access.set(tokens.access_token, account)
  refresh.set(tokens.refresh_token, account)
  return {
    ...tokens,
    expiration: after(seconds),
    refresh_expiration: after(604_800),
  }
}

const grow = (account: Account, token: string) =>
  account.email?.startsWith("growing@")
    ? "x".repeat((sizes.get(token) ?? 0) + 3000)
    : ""

async function readBody(request: IncomingMessage) {
  let text = ""
  for await (const chunk of request) text += String(chunk)
  const body: unknown = JSON.parse(text)
  return new Map(Object.entries(body ?? {}))
}

async function findAccount(token: string): Promise<Account | undefined> {
  const account = access.get(token)
  if (account || !issuer) {
    return account?.email?.startsWith("blocked@") ? undefined : account
  }
  const response = await fetch(`${issuer}/protocol/openid-connect/userinfo`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) return undefined
  const claims = new Map<string, unknown>(Object.entries(await response.json()))
  return {
    id: String(claims.get("sub")),
    name: String(claims.get("name")),
    email: String(claims.get("email")),
  }
}

const denied = (detail: string): [number, object] => [
  401,
  { type: "about:blank", title: "Unauthorized", status: 401, detail },
]

async function handle(request: IncomingMessage): Promise<[number, object]> {
  switch (`${request.method} ${request.url}`) {
    case "POST /api/v1/auth/sign-in": {
      const body = await readBody(request)
      if (body.get("password") !== "password") {
        return denied("Incorrect password.")
      }
      const email = String(body.get("email"))
      const account = { id: email, name: email.split("@")[0] ?? email, email }
      return [200, { ...issue(account), user_info: account }]
    }
    case "POST /api/v1/auth/refresh": {
      const token = String((await readBody(request)).get("refresh_token"))
      const account = refresh.get(token)
      refresh.delete(token) // one use, as strict providers do
      return !account || account.email?.startsWith("revoked@")
        ? denied("Invalid refresh token.")
        : [200, issue(account, grow(account, token))]
    }
    case "GET /api/v1/users/me": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      return account ? [200, account] : denied("Invalid token.")
    }
    default:
      return [404, { title: "Not Found", status: 404, detail: "Not Found" }]
  }
}

async function answer(request: IncomingMessage, response: ServerResponse) {
  const [status, body] = await handle(request).catch(
    (error: unknown): [number, object] => [
      500,
      { status: 500, detail: String(error) },
    ]
  )
  response
    .writeHead(status, { "Content-Type": "application/json" })
    .end(JSON.stringify(body))
}

createServer((request, response) => {
  void answer(request, response)
}).listen(port, () => {
  console.log(`Fake backend on http://localhost:${port}`)
})
