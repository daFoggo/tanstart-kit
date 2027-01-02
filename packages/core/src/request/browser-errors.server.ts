import { z } from "zod/mini"

import { describeError, writeLine } from "../request/log.server"
import { redis } from "../redis.server"

const MAX_BYTES = 16_000
const MAX_PER_MINUTE = 60
const text = (max: number) => z.string().check(z.maxLength(max))
const errorSchema = z.object({
  name: text(100),
  message: text(500),
  stack: text(4000),
  path: text(500).check(z.regex(/^\/[^?#]*$/)),
})

const answer = (status: number) => new Response(null, { status })

async function readText(request: Request) {
  const decoder = new TextDecoder()
  let size = 0
  let read = ""
  // why: Node answers only after a cancelled body has ended, so what is too much stays unread, https://nodejs.org/api/webstreams.html#readablestreamvaluesoptions
  const chunks = request.body?.values({ preventCancel: true }) ?? []
  for await (const chunk of chunks) {
    size += chunk.byteLength
    if (size > MAX_BYTES) return undefined
    read += decoder.decode(chunk, { stream: true })
  }
  return read + decoder.decode()
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    return undefined
  }
}

export function createBrowserErrorHandler(counter: string) {
  let minute = 0
  let count = 0

  async function isFlooded() {
    const now = Math.floor(Date.now() / 60_000)
    if (now !== minute) {
      minute = now
      count = 0
    }
    count += 1
    if (count > MAX_PER_MINUTE || !redis) return count > MAX_PER_MINUTE
    try {
      return (await redis.countInMinute(counter, now)) > MAX_PER_MINUTE
    } catch (error) {
      console.error("[errors] counted in this process only", error)
      return false
    }
  }

  return async function receiveBrowserError(request: Request) {
    if (request.headers.get("Sec-Fetch-Site") !== "same-origin") {
      return answer(403)
    }
    const size = Number(request.headers.get("Content-Length"))
    if (size > MAX_BYTES) return answer(413)
    if (await isFlooded()) return answer(429)
    const body = await readText(request)
    if (body === undefined) return answer(413)
    const { data } = errorSchema.safeParse(parse(body))
    if (!data) return answer(400)
    writeLine({ kind: "browser", path: data.path, ...describeError(data) })
    return answer(204)
  }
}
