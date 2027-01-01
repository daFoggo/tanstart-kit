import { subscribe } from "node:diagnostics_channel"
import { IncomingMessage, ServerResponse } from "node:http"
import { Server } from "node:net"

// why: a proxy that reuses a connection while we close it answers 502, and Cloudflare keeps its own for 90 seconds, https://developers.cloudflare.com/tunnel/reference/origin-parameters/#keepalivetimeout
const IDLE_MS = 95_000

type Started = {
  server: Server & { keepAliveTimeout: number }
  request: IncomingMessage
  response: ServerResponse
}

const isStarted = (message: unknown): message is Started =>
  typeof message === "object" &&
  message !== null &&
  "server" in message &&
  message.server instanceof Server &&
  "request" in message &&
  message.request instanceof IncomingMessage &&
  "response" in message &&
  message.response instanceof ServerResponse

export function keepConnectionsUsable() {
  subscribe("http.server.request.start", (message) => {
    if (!isStarted(message)) return
    const { server, request, response } = message
    server.keepAliveTimeout = IDLE_MS
    // why: Node throws away the rest of a body only when nobody began to read it, and until then the next request waits, https://github.com/nodejs/node/blob/v26.15.1/lib/internal/http/server.js
    response.once("finish", () => {
      request.removeAllListeners("data")
      request.resume()
    })
  })
}
