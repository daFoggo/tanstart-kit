import { subscribe } from "node:diagnostics_channel"
import { IncomingMessage, ServerResponse } from "node:http"
import { Server } from "node:net"

// why: a proxy that reuses a connection while we close it answers 502, and Cloudflare keeps its own for 90 seconds, https://developers.cloudflare.com/tunnel/reference/origin-parameters/#keepalivetimeout
const IDLE_MS = 95_000
const RECEIVE_MS = 30_000

type Started = {
  server: Server & {
    keepAliveTimeout: number
    requestTimeout: number
    headersTimeout: number
  }
  request: IncomingMessage & { _dump: () => void }
  response: ServerResponse
}

const isStarted = (message: unknown): message is Started =>
  typeof message === "object" &&
  message !== null &&
  "server" in message &&
  message.server instanceof Server &&
  "request" in message &&
  message.request instanceof IncomingMessage &&
  "_dump" in message.request &&
  "response" in message &&
  message.response instanceof ServerResponse

export function keepConnectionsUsable() {
  subscribe("http.server.request.start", (message) => {
    if (!isStarted(message)) return
    const { server, request, response } = message
    server.keepAliveTimeout = IDLE_MS
    server.requestTimeout = RECEIVE_MS
    // why: Node swaps the two when this one is larger, and its default is 60 seconds, https://github.com/nodejs/node/blob/v26.15.1/src/node_http_parser.cc
    server.headersTimeout = RECEIVE_MS
    // why: Node calls its private _dump only when nobody began to read the body, and until then the next request waits. resume() is not enough: a forwarded request is destroyed by now, https://github.com/nodejs/node/blob/v26.15.1/lib/internal/http/server.js
    // oxlint-disable-next-line no-underscore-dangle -- the name is Node's, docs/operations.md
    response.once("finish", () => request._dump())
  })
}
