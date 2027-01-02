import { connect } from "node:net"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { ports } from "./helpers/ports"
import { signIn } from "./helpers/sign-in"

const tooBig = 12_000_000

function post(
  port: number,
  path: string,
  body: Buffer,
  { isChunked }: { isChunked: boolean }
) {
  const socket = connect(port, "localhost")
  let received = ""
  socket.on("data", (chunk) => (received += chunk.toString("latin1")))
  socket.on("error", () => {})
  socket.write(
    [
      `POST ${path} HTTP/1.1`,
      "Host: localhost",
      `Origin: http://localhost:${ports.web}`,
      "Sec-Fetch-Site: same-origin",
      "x-tsr-serverFn: true",
      "Content-Type: application/json",
      isChunked
        ? "Transfer-Encoding: chunked"
        : `Content-Length: ${body.byteLength}`,
      "\r\n",
    ].join("\r\n")
  )
  if (isChunked) socket.write(`${body.byteLength.toString(16)}\r\n`)
  socket.write(body)
  if (isChunked) socket.write("\r\n0\r\n\r\n")
  return {
    head: async () => {
      await expect.poll(() => received).toContain("\r\n\r\n")
      socket.destroy()
      return received.split("\r\n\r\n")[0]
    },
  }
}

async function recordSignIn(page: Page) {
  const sent = page.waitForRequest(
    (request) =>
      request.method() === "POST" && request.url().includes("/_serverFn/")
  )
  await page.goto("/login")
  await signIn(page, "lan")
  const request = await sent
  const body = request.postDataBuffer()
  if (!body) throw new Error("the sign-in sent no body")
  return { path: new URL(request.url()).pathname, body }
}

for (const [name, port, path] of [
  ["web", ports.web, "/_serverFn/any"],
  ["the dashboard", ports.dashboard, "/dashboard/_serverFn/any"],
  ["the dashboard through web", ports.web, "/dashboard/_serverFn/any"],
] as const) {
  for (const isChunked of [false, true]) {
    test(`${name} refuses a body of 12 MB${isChunked ? " in chunks" : ""}`, async () => {
      const body = Buffer.alloc(tooBig, "x")
      expect(await post(port, path, body, { isChunked }).head()).toContain(
        "HTTP/1.1 413"
      )
    })
  }
}

test("a sign-in that a proxy sends in chunks still works", async ({ page }) => {
  const { path, body } = await recordSignIn(page)
  const answer = post(ports.web, path, body, { isChunked: true })
  expect(await answer.head()).toMatch(/^set-cookie: web=[^;]{50}/im)
})
