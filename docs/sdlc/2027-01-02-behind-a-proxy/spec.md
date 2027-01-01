# Spec: connections that a proxy uses again

Status: approved, by delegation: the owner lets the agents fix faults of the kit that a project found. Lane M, risky: `packages/core/**` and `apps/*/vite.config.ts`.

## Intent

> A shop built from the kit found three faults that the kit has too, measured with the built apps behind a proxy that reuses connections (Caddy, Cloudflare Tunnel):
>
> 1. `packages/core/src/request/browser-errors.server.ts` stops reading a body that is too big and leaves the rest unread. On a connection that the proxy reuses, the next request of another visitor waited about 6 seconds. [...]
> 2. The same stall when web forwards a request to the dashboard and the dashboard answers before the body was read: h3's proxy. [...]
> 3. Node closes an idle connection after 5 seconds. A request that the proxy sends at that moment answers 502, for example a form that somebody took 8 seconds to fill. Cloudflare keeps idle connections for 90 seconds. [...]
>
> That is the evidence, not the order to copy: first see each fault in the kit with a failing test or a small real run [...], then fix it in the way that fits the kit, with the smallest change.

The brief of the main agent of that shop, 2027-01-02.

One visitor must not wait for, or lose a request to, what another one sent before on the same connection.

## Requirements

1. After an answer that came before the end of the body, the next request on the connection is answered: for web, the dashboard, and the dashboard through web, with a `Content-Length` and in chunks. Proved by: `apps/web/e2e/reused-connection.spec.ts`.
2. Both apps keep an idle connection for 95 seconds. Proved by: the same file, which reads the `Keep-Alive` header, and one run that waits 91 seconds.

## Design

`packages/core/src/request/connections.server.ts` listens to `http.server.request.start` of `node:diagnostics_channel`. It sets `keepAliveTimeout` of the server, and when the response is finished it calls `_dump` of the request, as Node does for a body that nobody read: late chunks are thrown away, also when the request was destroyed by then, which the forwarding of h3 does. Each app loads it as a plugin of Nitro in `src/connections.ts`, so it also sees what web forwards, which never reaches `src/server.ts`.

## Approaches considered

- **As the shop did**: read to the end in the reader, patch h3, set the timeout in the server entry. Refused: three places, a patch to carry along, and it misses a case that the kit has, a report refused by its `Content-Length` before we read it.
- **`Connection: close` on such answers**: refused. h3 drops that header from what it forwards, and closing while the proxy still sends can lose the answer.
- **`node.keepAliveTimeout` in Nitro's server entry**: Nitro reads it only from a server entry of its own, and Start is not one.

## Safe because

- Node does the same by itself for a body that nobody began to read (`_dump` in its `internal/http/server`). srvx makes a stream of the body as soon as something touches it, and then Node leaves it alone.
- A body without an end is cut off by the `requestTimeout` of Node, 300 seconds, as before. What arrives is not kept.

## Areas of concern

- Code that goes on reading the body after its answer is finished loses the rest. Nothing in the kit does that.
- A client that stops in the middle of a body still holds its connection, up to those 300 seconds. Once the answer was sent that is longer than before: about 96 seconds instead of 6.
- `_dump` is private to Node. Without it the listener does nothing, and the test turns red.
- On Vercel the platform owns the connections. The build was made, not deployed.

## Fresh read

Not run: the change was built by a subagent that may start no other agent.

## Open questions carried forward

None.
