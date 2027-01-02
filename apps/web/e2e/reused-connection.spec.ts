import { connect } from "node:net"

import { expect, test } from "@playwright/test"

import { ports } from "./helpers/ports"

const size = 5_000_000
const moreThanTheLimit = 3_000_000
const shorterThanTheStall = 4000

function open(port: number) {
  const socket = connect(port, "localhost")
  let received = ""
  socket.on("data", (chunk) => (received += chunk.toString("latin1")))
  socket.on("error", () => {})
  return {
    socket,
    answer: async () => {
      await expect
        .poll(() => received, { timeout: shorterThanTheStall })
        .toContain("\r\n\r\n")
      const head = received
      received = ""
      return head
    },
  }
}

const send = (method: string, path: string, headers: string[] = []) =>
  [
    `${method} ${path} HTTP/1.1`,
    "Host: localhost",
    "Sec-Fetch-Site: same-origin",
    ...headers,
    "\r\n",
  ].join("\r\n")

const withLength = [`Content-Length: ${size}`]
const inChunks = ["Transfer-Encoding: chunked"]

for (const { name, port, base, headers } of [
  { name: "web", port: ports.web, base: "", headers: withLength },
  { name: "web, in chunks", port: ports.web, base: "", headers: inChunks },
  {
    name: "the dashboard",
    port: ports.dashboard,
    base: "/dashboard",
    headers: inChunks,
  },
  {
    name: "the dashboard through web",
    port: ports.web,
    base: "/dashboard",
    headers: withLength,
  },
  {
    name: "the dashboard through web, in chunks",
    port: ports.web,
    base: "/dashboard",
    headers: inChunks,
  },
]) {
  test(`a body that is too big for ${name} does not hold up the next request on its connection`, async () => {
    const { socket, answer } = open(port)
    socket.write(send("POST", `${base}/api/browser-errors`, headers))
    if (headers === inChunks) socket.write(`${size.toString(16)}\r\n`)
    socket.write(Buffer.alloc(moreThanTheLimit, "x"))
    expect(await answer()).toContain("HTTP/1.1 413")

    socket.write(Buffer.alloc(size - moreThanTheLimit, "x"))
    if (headers === inChunks) socket.write("\r\n0\r\n\r\n")
    socket.write(send("GET", `${base}/api/health`))
    expect(await answer()).toContain("HTTP/1.1 200")
    socket.destroy()
  })
}

for (const [name, port, path] of [
  ["web", ports.web, "/api/health"],
  ["the dashboard", ports.dashboard, "/dashboard/api/health"],
] as const) {
  test(`${name} keeps an idle connection longer than a proxy in front does`, async () => {
    const { socket, answer } = open(port)
    socket.write(send("GET", path))
    expect((await answer()).toLowerCase()).toContain("keep-alive: timeout=95")
    socket.destroy()
  })
}
