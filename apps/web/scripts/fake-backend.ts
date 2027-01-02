import { randomUUID } from "node:crypto"
import { createServer } from "node:http"
import type { IncomingMessage, ServerResponse } from "node:http"

type Account = {
  id: string
  name: string
  email: string | null
  roles?: string[]
}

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
    : account.email?.startsWith("no-refresh@")
      ? -60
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
  const payload = Buffer.from(token.split(".")[1] ?? "", "base64url")
  return {
    id: String(claims.get("sub")),
    name: String(claims.get("name")),
    email: String(claims.get("email")),
    roles: payload.includes('"admin"') ? ["admin"] : [],
  }
}

const projects = Array.from({ length: 35 }, (_, index) => ({
  id: String(index + 1),
  name: `Project ${String(index + 1).padStart(2, "0")}`,
  owner: ["An", "Binh", "Chi"][index % 3] ?? "",
  created_at:
    index === 0
      ? "2026-11-30T16:00:00+07:00"
      : new Date(Date.UTC(2026, 10, 30 - index, 9)).toISOString(),
}))
const users = Array.from({ length: 24 }, (_, index) => {
  const name = `User ${String(index + 1).padStart(2, "0")}`
  return {
    id: String(index + 1),
    name,
    email:
      index === 3
        ? null
        : `${name.toLowerCase().replace(" ", "")}@example.test`,
    roles: index % 8 === 0 ? ["admin"] : [],
  }
})
const sortKeys = new Map<string, "name" | "owner" | "created_at">([
  ["owner", "owner"],
  ["created", "created_at"],
])
const created = new Map<string, typeof projects>()
const refusedNames = new Map([
  ["signed out", 401],
  ["forbidden", 403],
  ["broken", 500],
  ["unavailable", 503],
])
const visits = new Map<string, number>()
const requestIds = new Set<unknown>()

function listProjects(account: Account, params: URLSearchParams) {
  const size = Number(params.get("page_size"))
  const start = (Number(params.get("page")) - 1) * size
  const sort = params.get("sort") ?? "name"
  const key = sortKeys.get(sort.replace("-", "")) ?? "name"
  const q = (params.get("q") ?? "").toLowerCase()
  const found = [...projects, ...(created.get(account.id) ?? [])]
    .filter(({ name }) => name.toLowerCase().includes(q))
    .toSorted((a, b) => a[key].localeCompare(b[key]))
  if (sort.startsWith("-")) found.reverse()
  return { items: found.slice(start, start + size), total: found.length }
}

function listUsers(params: URLSearchParams) {
  const size = Number(params.get("page_size"))
  const start = (Number(params.get("page")) - 1) * size
  return { items: users.slice(start, start + size), total: users.length }
}

function refusal(name: string): [number, object] | undefined {
  if (name.includes("/")) {
    const detail = [{ loc: ["body", "name"], msg: `Bad: ${name}`, type: "x" }]
    return [422, { detail, code: "validation_error" }]
  }
  const status = refusedNames.get(name)
  return status ? [status, { status, detail: `No ${name}.` }] : undefined
}

const items = Array.from({ length: 25 }, (_, index) => {
  const name = `Item ${String(index + 1).padStart(2, "0")}`
  return { id: name, name }
})
const createdItems = new Map<string, typeof items>()

function listItems(account: Account, params: URLSearchParams) {
  const size = Number(params.get("page_size"))
  const start = (Number(params.get("page")) - 1) * size
  const q = (params.get("q") ?? "").toLowerCase()
  const found = [...items, ...(createdItems.get(account.id) ?? [])]
    .filter(({ name }) => name.toLowerCase().includes(q))
    .toSorted((a, b) => a.name.localeCompare(b.name))
  if (params.get("sort") === "-name") found.reverse()
  return { items: found.slice(start, start + size), total: found.length }
}

function createItem(
  account: Account,
  name: string
): [number, object] | Promise<never> {
  if (name === "hang") return new Promise<never>(() => {})
  const refused = refusal(name)
  if (refused) return refused
  const own = createdItems.get(account.id) ?? []
  if ([...items, ...own].some((item) => item.name === name)) {
    return [409, { detail: `${name} exists.`, code: "name_taken" }]
  }
  const item = { id: randomUUID(), name }
  createdItems.set(account.id, [...own, item])
  return [201, item]
}

function createProject(account: Account, name: string): [number, object] {
  const refused = refusal(name)
  if (refused) return refused
  const own = created.get(account.id) ?? []
  if ([...projects, ...own].some((project) => project.name === name)) {
    return [409, { detail: `${name} exists.`, code: "name_taken" }]
  }
  const project = {
    id: randomUUID(),
    name,
    owner: account.name,
    created_at: new Date().toISOString(),
  }
  created.set(account.id, [...own, project])
  return [201, project]
}

const denied = (detail: string): [number, object] => [
  401,
  { type: "about:blank", title: "Unauthorized", status: 401, detail },
]

async function handle(request: IncomingMessage): Promise<[number, object]> {
  const url = new URL(request.url ?? "/", "http://localhost")
  requestIds.add(request.headers["x-request-id"])
  const [, asked] = url.pathname.split("/requests/")
  if (asked) return [requestIds.has(asked) ? 200 : 404, {}]
  switch (`${request.method} ${url.pathname}`) {
    case "POST /api/v1/auth/sign-in": {
      const body = await readBody(request)
      if (body.get("password") !== "password") {
        return denied("Incorrect password.")
      }
      const email = String(body.get("email"))
      const name = email.split("@")[0] ?? email
      const roles = name === "admin" ? ["admin"] : []
      const account = { id: email, name, email, roles }
      return [200, { ...issue(account), user_info: account }]
    }
    case "POST /api/v1/auth/refresh": {
      const token = String((await readBody(request)).get("refresh_token"))
      const account = refresh.get(token)
      if (account?.email?.startsWith("no-refresh@")) {
        return [503, { status: 503, detail: "Busy." }]
      }
      refresh.delete(token)
      return !account || account.email?.startsWith("revoked@")
        ? denied("Invalid refresh token.")
        : [200, issue(account, grow(account, token))]
    }
    case "GET /api/v1/probe":
    case "GET /api/v1/users/me": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      if (account?.email?.startsWith("forbidden@")) {
        return [403, { status: 403, detail: "Not allowed." }]
      }
      if (account?.email?.startsWith("down@")) {
        return [500, { status: 500, detail: "Broken." }]
      }
      if (account?.email?.startsWith("gone@")) {
        return [404, { status: 404, detail: "No such user." }]
      }
      if (account?.email?.startsWith("busy")) {
        const count = (visits.get(account.id) ?? 0) + 1
        visits.set(account.id, count)
        if (count === 1) return [503, { status: 503, detail: "Busy." }]
      }
      return account ? [200, account] : denied("Invalid token.")
    }
    case "GET /api/v1/users": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      if (!account) return denied("Invalid token.")
      return account.roles?.includes("admin")
        ? [200, listUsers(url.searchParams)]
        : [403, { status: 403, detail: "Not allowed." }]
    }
    case "GET /api/v1/probe/items":
    case "POST /api/v1/probe/items": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      if (!account) return denied("Invalid token.")
      return request.method === "GET"
        ? [200, listItems(account, url.searchParams)]
        : createItem(account, String((await readBody(request)).get("name")))
    }
    case "GET /api/v1/projects": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      if (account?.email?.startsWith("no-list@")) {
        return [503, { status: 503, detail: "Busy." }]
      }
      if (account?.email?.startsWith("refused@")) {
        return [403, { status: 403, detail: "Not allowed." }]
      }
      if (account?.email?.startsWith("no-projects@")) {
        return [200, { items: [], total: 0 }]
      }
      return account
        ? [200, listProjects(account, url.searchParams)]
        : denied("Invalid token.")
    }
    case "POST /api/v1/projects": {
      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
      const account = await findAccount(token)
      const name = String((await readBody(request)).get("name"))
      return account ? createProject(account, name) : denied("Invalid token.")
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
