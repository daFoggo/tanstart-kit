import { z } from "zod/mini"

import { describeError, writeLine } from "./log.server"

const MAX_BYTES = 16_000
const MAX_PER_MINUTE = 60
const text = (max: number) => z.string().check(z.maxLength(max))
const errorSchema = z.object({
  name: text(100),
  message: text(500),
  stack: text(4000),
  path: text(500).check(z.regex(/^\/[^?#]*$/)),
})

// shortcut: counted per server process, limit it at the proxy when the log gets flooded
let minute = 0
let count = 0
function isFlooded() {
  const now = Math.floor(Date.now() / 60_000)
  if (now !== minute) {
    minute = now
    count = 0
  }
  count += 1
  return count > MAX_PER_MINUTE
}

const answer = (status: number) => new Response(null, { status })

export async function receiveBrowserError(request: Request) {
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") {
    return answer(403)
  }
  const size = Number(request.headers.get("Content-Length"))
  if (!(size > 0 && size <= MAX_BYTES)) return answer(413)
  if (isFlooded()) return answer(429)
  const body: unknown = await request.json().catch(() => undefined)
  const { data } = errorSchema.safeParse(body)
  if (!data) return answer(400)
  writeLine({ kind: "browser", path: data.path, ...describeError(data) })
  return answer(204)
}
