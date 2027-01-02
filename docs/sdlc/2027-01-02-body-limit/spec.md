# Spec: a limit on the size and time of a request body

Status: approved, by delegation: the owner lets the agents fix faults of the kit that a project found. Lane M, risky: `packages/core/**`.

## Intent

> S1, no size or time limit on request bodies in the kit (packages/core/src/request/server-entry.server.ts). Every server function takes a body without sign-in, and in khanh-linh-furniture one body of 12 MB ended the process. Reproduce it on the kit before you fix it, then fix it with a limit and a deadline.

The brief of the owner's agent, 2027-01-02.

A stranger must not be able to end the server, or to hold a connection for minutes, with one request.

## Requirements

1. A body of more than 2 MB gets a 413 and reaches no code of the app: for web, the dashboard, and the dashboard through web, with a `Content-Length` and in chunks. Proved by: `apps/web/e2e/body-limit.spec.ts`.
2. A smaller body arrives whole, in chunks too. Proved by: `packages/core/src/request/__tests__/server-entry.server.test.ts`, and the sign-in in chunks in `apps/web/e2e/body-limit.spec.ts`.
3. A body that has not arrived after 30 seconds gets a 408, at the next check of Node, which comes every 30 seconds: so after 30 to 60 seconds. Proved by: `packages/core/src/request/__tests__/connections.server.test.ts` for the values, and one measured run.
4. The next request on the connection is still answered. Proved by: `apps/web/e2e/reused-connection.spec.ts`.
5. The same as in 1 holds for a smaller body in very many pieces, and a body that breaks off gets a 400. Proved by: `packages/core/src/request/__tests__/server-entry.server.test.ts`.

## Design

- **Size**: `createEntry` refuses by `Content-Length` first. Every other body is read from a copy of the request up to the limit, and the app then reads the original. Each piece counts for at least 256 bytes, because it waits in the copy as an object of its own: 2 MB in pieces of one byte ended the process too. The constants are `MAX_BODY_BYTES` and `MIN_PIECE_BYTES` in `packages/core/src/request/server-entry.server.ts`.
- **Time**: `connections.server.ts` sets `requestTimeout` and `headersTimeout` of the server, next to `keepAliveTimeout`. The constant is `RECEIVE_MS` there. Node answers the 408.
- **The dashboard through web**: web forwards the body as it comes and keeps none of it. The dashboard refuses it, and web hands on the 413.

## Approaches considered

- **`maxRequestBodySize` of srvx**: Nitro passes it on only from a server entry of its own, and Start is not one.
- **`bodyLimit` of h3**: refuses by length, but a body in chunks fails inside Start, which answers 500 and writes an error. Nitro also runs its route rules, and so the proxy, before such a middleware: it would reach no more than `createEntry` does.
- **The version of the shop**: reads every body into memory with a timer of its own and builds a new request. Larger, and the new request loses what srvx adds to it.
- **Refuse a body without a length (411)**: a proxy may send one in chunks that the browser sent with a length.

## Safe because

- No route of the kit takes an upload. The largest body of its own is a report of a browser error, 16 KB at most, which keeps its own smaller limit because it is written to the log.
- `requestTimeout` counts only until the body has arrived: a slow answer is not cut off. Tried on Node 26.15.1.

## Areas of concern

- A body in chunks, and any body that web forwards to the dashboard, can be refused just below 2 MB, because small pieces at the ends of chunks count for more than they hold. Measured through web: none of 75 at 1,990,000 bytes, 1 of 75 at 1,995,000, 38 of 75 at 2,000,000.
- A body is in memory twice until the app has read it, 4 MB at most.
- The limit is for one request. Many at once still add up; a rate limit belongs in the proxy.
- `headersTimeout` must not be larger than `requestTimeout`: Node then swaps the two without a word, and the deadline would be 60 seconds.
- On Vercel the platform owns the connection, so its own limits hold for the time.

## Fresh read

Not run: the change was built by a subagent that may start no other agent.

## Open questions carried forward

None.
