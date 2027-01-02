import { once } from "node:events"
import { createServer } from "node:http"

import { expect, test } from "vite-plus/test"

import { keepConnectionsUsable } from "../connections.server"

test("gives a request 30 seconds to arrive", async () => {
  keepConnectionsUsable()
  const server = createServer((_request, response) => response.end())
  server.listen(0)
  await once(server, "listening")
  const address = server.address()
  if (typeof address !== "object" || !address) throw new Error("no port")
  await fetch(`http://localhost:${address.port}`)
  server.close()

  expect(server.requestTimeout).toBe(30_000)
  expect(server.headersTimeout).toBeLessThanOrEqual(server.requestTimeout)
})
