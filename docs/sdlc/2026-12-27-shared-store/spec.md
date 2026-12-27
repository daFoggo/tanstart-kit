# Spec: share sessions and limits between server instances

Status: approved by the owner on 2026-12-27 ("follow the sdlc loop until all of it is done"). Source: conversation, 2026-12-27, and both entries in `docs/sdlc/debt.md`. Record: none. Base: `de0d10b`
Lane: L. It changes sign-in, the environment, a dependency and CI. Review budget: R1, then up to two scoped rounds.

## Intent

In the owner's words: "fix everything for good, so that no limits are left", including the two that matter "when several instances run": a token refresh is shared within one process only, and the limit of 60 browser errors a minute counts in one process. Vercel, where `main` is deployed, can run several instances.

The outcome: with a Redis configured, any number of instances behaves like one. Without it, the app works as today on one server, with no new service to run.

## Requirements

1. `REDIS_URL` is optional and accepts `redis://` and `rediss://`. Any other value stops the app like every invalid variable does. Proved by: `env.server.test.ts`.
2. Without `REDIS_URL`, sessions, cookies and the error limit behave as today. Proved by: the existing unit and e2e tests, unchanged, with it unset.
3. With `REDIS_URL`, parallel requests on two instances refresh a session once, also when the provider allows each refresh token once. Proved by: e2e with Keycloak at `refreshTokenMaxReuse: 0` and two app servers.
4. Sign-out wins over a refresh that runs at the same time: the session stays ended, and the token that the refresh got is revoked where the provider supports it. Proved by: unit test with a held refresh. An e2e cannot hold this moment, because the sign-out request itself waits for a running refresh.
5. With `REDIS_URL`, a copied cookie stops working after sign-out, for every provider. Proved by: e2e with the password provider on two servers.
6. A response lost during a refresh does not sign the visitor out: the next request with the old cookie works. Proved by: unit test that drops the cookies of the refreshing response.
7. All instances together accept 60 browser errors a minute. Proved by: e2e that posts to two servers, in the separate Redis run.
8. When Redis is down, a visitor with a session cookie keeps it. Public pages, `/login` and `/api/*` answer as for a guest. A protected page or function answers 503 with the "service unavailable" page, never a redirect to `/login`. Sign-out fails with a visible message and keeps the cookie, because the session would otherwise live on unseen. The error limit counts in the process. Each failure is logged without the URL of Redis. When Redis is back, the session works without a new sign-in. Proved by: unit tests, and a run that stops and starts Redis.
9. Redis never holds a readable token or a usable session id. Proved by: unit test that reads what the store received.
10. CI runs the whole e2e suite without Redis, Keycloak included, as today, and then a separate Redis run with its own spec files. Proved by: the CI file and a local run of the same commands.
11. The guides describe `REDIS_URL`, and both debt entries and their `shortcut:` comments are gone. Proved by: the link test and the review.
12. Added on 2026-12-27, when the owner asked for it: Redis's own skills that fit are installed like the others, and `docs/redis.md` says what we keep in Redis, the rules, and how to run it in production. Proved by: the skill and link tests, a trial of the access rule on Redis 8.4, and the review.

## Design

- **`packages/auth`** gets an optional `store` in `createAuth`. Its type is small: `get`, `set` with a lifetime, `replace` (write only when the key exists), `take` (read and delete), `lock` and `unlock`. `lock` answers at once with an owner token or nothing, and `unlock` needs that token, so a process never removes the lock of another. The waiting is in this package. The package does not know Redis.
- **With a store**, the cookie holds only a random 32-byte session id, still encrypted. The record (provider, tokens, user) is encrypted with `SESSION_SECRET` and stored under the SHA-256 of the id for 30 days, extended at each refresh. A request that refreshed, or waited for a refresh, also saves the cookie again, so an active visitor stays signed in as today.
- **Redis down.** `load()` gets a third result, `unavailable`, beside a session and none. `requireSession` and the `_authed` route turn it into `ApiError(503)`; everything else treats it as a guest.
- **Refresh.** Take a lock of 30 s for the session, longer than the providers' 10 s timeouts for discovery and refresh together. Read the record again; when another instance has refreshed it, use that. Otherwise refresh and `replace` the record. When the record is gone, someone signed out: revoke the new token and return no session. When the provider rejects the refresh, read the record once more: if it changed, another instance was faster, so use it; only an unchanged record ends the session. Others wait for the lock for at most 25 s, then follow today's outage path.
- **Sign-out** takes the record first and drops the cookie only when that worked. **`clear`**, used when the backend refuses the token, drops the cookie in any case. A sign-in makes a new id and deletes the previous record.
- **`apps/web/src/lib/redis.server.ts`** holds the one client (`@redis/client` 6.4.0, no dependencies of its own) and implements the store. It connects on first use, gives up on a command after 2 s, and does not queue commands while disconnected.
- **Error limit.** `INCR` with an expiry on a key for the minute; in the process when there is no Redis or it fails.
- **Keys** start with the app's `cookieName` and the host of `APP_URL`, so apps, previews and production can share one Redis without sharing sessions or limits.
- **Local and CI.** `compose.yaml` gets a `redis` service. The realm file gets a second realm with `refreshTokenMaxReuse: 0`; the first keeps 5. `E2E_REDIS=1` selects a Playwright run of its own with two app servers from one build. It runs apart from the main suite, because it uses up the error limit and its cookies never grow.
- **Follows** `docs/auth.md`, `docs/operations.md`, `docs/testing.md`, `docs/standards.md`.

## Approaches considered

| Approach                                                        | Trade-off                                                                                                         |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Sessions in an optional Redis, chosen**                       | closes both debts, and copied cookies die at sign-out. One more service, only for those who run several instances |
| Redis holds only a refresh lock and its result for some seconds | smaller, but a copied cookie still works, and a visitor whose response was lost is still signed out later         |
| Redis required                                                  | one code path, but every small deployment needs a Redis                                                           |
| No Redis: Keycloak reuse 5, limit at the proxy                  | today's answer. It weakens a security setting of the realm and does not make sign-out win                         |

On 2026-12-25 the owner left Redis out because it is one more service to run. This spec keeps it optional for that reason.

## Safe because

- **The lock and `replace` give one refresh, and sign-out wins.** Tried on 2026-12-27 in a scratch folder: two Node.js processes, real Redis 8 and Keycloak 26.4.7 with reuse 0. The trial held the design's Redis commands, not the code of this repo.

  | Case                                                         | Result                                           |
  | ------------------------------------------------------------ | ------------------------------------------------ |
  | Both processes refresh the same token without a store        | 6 of 15 rounds lose a refresh                    |
  | With the store, 10 parallel requests, two refreshes in a row | 0 of 30 failed, always one refresh               |
  | Sign-out during a refresh                                    | 0 of 20 sessions left, 0 of 20 old tokens usable |
  | 100 reports from two processes, limit 60                     | 60 accepted                                      |

- **Who could abuse it.** Someone who reads Redis gets encrypted records and hashed ids. Someone who can write to it can delete sessions, but cannot forge one without `SESSION_SECRET`. A visitor cannot choose a session id, because the cookie is encrypted.

## Areas of concern

- **Turning `REDIS_URL` on, off, or emptying Redis signs everyone out once.** An old cookie has tokens and no id; it is not migrated.
- **A crash between the provider's answer and `replace` loses the new token.** With reuse 0 that one visitor signs in again. No store can close this gap.
- **Production changes only when a `REDIS_URL` exists in Vercel.** Creating that service costs an account and possibly money, so it is the owner's step.
- **Behaviour on Vercel itself is `unproven`**: connections there can be frozen between requests. A preview with `REDIS_URL` settles it.

## Out of scope

Signing a user out on all devices; Redis Cluster.

## Fresh read

Understood as: with an optional `REDIS_URL`, the cookie holds only a random session id and the encrypted session lives in Redis, where a 30 s lock lets one instance refresh while the others wait. The browser error limit moves there too. Without the variable nothing changes.

Points: 10, used: 10. They fixed the name of the compose file and settled what happens when Redis is down, sign-out during an outage, renewal of the cookie, ownership of the lock, which tests run in which mode, the key prefix and where the waiting happens.

Different from what the user asked: nothing changes in production until the owner adds a `REDIS_URL`. Added: a copied cookie stops working after sign-out.
