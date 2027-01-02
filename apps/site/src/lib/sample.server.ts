import {
  deleteCookie,
  getCookie,
  setCookie,
} from "@tanstack/react-start/server"
import { z } from "zod/mini"

import { samplePassword, samplePeople } from "./sample-people"

const PROJECTS = "sample-projects"
const BUSY = "sample-busy"
const NAME_MAX = 60
const OWN_MAX = 20
const COOKIE_MAX = 3800
const DAY = 24 * 60 * 60
const YEAR = 365 * DAY

type Answer = [status: number, body: object]
type Who = keyof typeof samplePeople

const cookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secure: import.meta.env.PROD,
} as const

const ownSchema = z
  .array(
    z.tuple([
      z.string().check(z.minLength(1), z.maxLength(NAME_MAX)),
      z.int().check(z.minimum(0), z.maximum(100 * YEAR)),
      z.enum(["admin", "member"]),
    ])
  )
  .check(z.maxLength(OWN_MAX))
type Own = z.output<typeof ownSchema>

const pack = (own: Own) =>
  Buffer.from(JSON.stringify(own)).toString("base64url")

function unpack(value: string) {
  try {
    return ownSchema.parse(
      JSON.parse(Buffer.from(value, "base64url").toString())
    )
  } catch {
    return undefined
  }
}

function readOwn(): Own {
  const value = getCookie(PROJECTS)
  if (!value) return []
  const own = unpack(value)
  if (!own) deleteCookie(PROJECTS, { path: "/" })
  return own ?? []
}

function writeOwn(own: Own) {
  let kept = own.slice(-OWN_MAX)
  // why: a browser refuses a cookie of more than 4096 bytes, its name and options included, https://httpwg.org/specs/rfc6265.html#limits
  while (pack(kept).length > COOKIE_MAX) kept = kept.slice(1)
  setCookie(PROJECTS, pack(kept), { ...cookieOptions, maxAge: YEAR })
}

const seeds = Array.from({ length: 35 }, (_, index) => ({
  id: String(index + 1),
  name: `Atlas ${String(index + 1).padStart(2, "0")}`,
  owner: ["An", "Bình", "Chi"][index % 3] ?? "",
  created_at:
    index === 0
      ? "2026-11-30T16:00:00+07:00"
      : new Date(Date.UTC(2026, 10, 30 - index, 9)).toISOString(),
}))

const listAll = () => [
  ...seeds,
  ...readOwn().map(([name, seconds, who]) => ({
    id: `own-${name}`,
    name,
    owner: samplePeople[who].name,
    created_at: new Date(seconds * 1000).toISOString(),
  })),
]

const firstNames =
  "An Bình Chi Dung Giang Hà Hải Hoa Hùng Khánh Lan Linh Mai Minh Nam Nga Ngọc Phúc Quân Sơn Thảo Trang Tuấn Vy"
const users = firstNames.split(" ").map((name, index) => ({
  id: String(index + 1),
  name,
  email: index === 3 ? null : `user${index + 1}@example.test`,
  roles: index % 8 === 0 ? ["admin"] : [],
}))

const sortKeys = new Map<string, "name" | "owner" | "created_at">([
  ["owner", "owner"],
  ["created", "created_at"],
])

function cut(rows: object[], params: URLSearchParams): Answer {
  const size = Number(params.get("page_size"))
  const start = (Number(params.get("page")) - 1) * size
  return [200, { items: rows.slice(start, start + size), total: rows.length }]
}

function listProjects(params: URLSearchParams) {
  const sort = params.get("sort") ?? "name"
  const key = sortKeys.get(sort.replace("-", "")) ?? "name"
  const q = (params.get("q") ?? "").toLowerCase()
  const found = listAll()
    .filter(({ name }) => name.toLowerCase().includes(q))
    .toSorted((a, b) =>
      key === "created_at"
        ? Date.parse(a.created_at) - Date.parse(b.created_at)
        : a[key].localeCompare(b[key])
    )
  return cut(sort.startsWith("-") ? found.toReversed() : found, params)
}

const failures = new Map([
  ["signed out", 401],
  ["forbidden", 403],
  ["broken", 500],
  ["unavailable", 503],
])

const bodySchema = z.record(z.string(), z.unknown())

function createProject(who: Who, name: string): Answer {
  const failure = failures.get(name)
  if (failure) return [failure, { detail: `No ${name}.` }]
  if (!name || name.length > NAME_MAX || name.includes("/")) {
    return [422, { detail: [{ loc: ["body", "name"], msg: "Bad name" }] }]
  }
  if (listAll().some((project) => project.name === name)) {
    return [409, { code: "name_taken" }]
  }
  const seconds = Math.floor(Date.now() / 1000)
  writeOwn([...readOwn(), [name, seconds, who]])
  return [
    201,
    {
      id: `own-${name}`,
      name,
      owner: samplePeople[who].name,
      created_at: new Date(seconds * 1000).toISOString(),
    },
  ]
}

function beBusy(): Answer {
  if (getCookie(BUSY)) {
    deleteCookie(BUSY, { path: "/" })
    return [200, {}]
  }
  setCookie(BUSY, "1", { ...cookieOptions, maxAge: 60 })
  return [503, {}]
}

const isWho = (name: string): name is Who => Object.hasOwn(samplePeople, name)

function findWho({ headers }: Request) {
  const who = headers.get("Authorization")?.replace("Bearer sample-", "") ?? ""
  return isWho(who) ? who : undefined
}

function signIn(email: string, password: string): Answer {
  const who = email.replace(/@example\.test$/, "")
  if (!isWho(who) || email === who || password !== samplePassword) {
    return [401, {}]
  }
  return [
    200,
    {
      access_token: `sample-${who}`,
      refresh_token: `sample-${who}`,
      expiration: new Date(Date.now() + YEAR * 1000).toISOString(),
      user_info: samplePeople[who],
    },
  ]
}

async function handle(request: Request): Promise<Answer> {
  const { pathname, searchParams } = new URL(request.url)
  const body =
    request.method === "POST" ? bodySchema.parse(await request.json()) : {}
  const ask = `${request.method} ${pathname}`
  if (ask === "POST /auth/sign-in") {
    return signIn(String(body.email), String(body.password))
  }
  const who = findWho(request)
  if (!who) return [401, {}]
  switch (ask) {
    case "GET /users/me":
      return [200, samplePeople[who]]
    case "GET /users":
      return who === "admin" ? cut(users, searchParams) : [403, {}]
    case "GET /projects":
      return listProjects(searchParams)
    case "POST /projects":
      return createProject(who, String(body.name))
    case "GET /faults/down":
      return [500, {}]
    case "GET /faults/busy":
      return beBusy()
    case "POST /notes":
      return [failures.get(String(body.answer)) ?? 201, {}]
    default:
      return [404, {}]
  }
}

export async function answer(request: Request): Promise<Response> {
  const [status, body] = await handle(request)
  return Response.json(body, { status })
}
