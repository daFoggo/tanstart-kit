# Review

Base: `de0d10b`. Budget: three rounds. Each reviewer and the verifier was a separate Orca worker.

## R1, full: must 1, should 3, minor 1

Snapshot: `dc3e8d656e2d3a0c639b5f32fc08f196195305b6`. All five were fixed in one pass, after the verifier had reported. The tests of 1, 2 and 5 failed first.

- Must 1: only `get` was tried again on a dead connection. After Redis closed an idle one, the next sign-in failed, and a refresh could lose its new token. Fixed: `set` and `replace` are tried once more too. Both are harmless when done twice.
- Should 2: the raw error was attached as `cause`, so the log could name the host of Redis. Fixed: only a short reason leaves `redis.server.ts`. For a refusal by Redis that is its code, such as `NOPERM`.
- Should 3: no test dropped a connection. Fixed: `redis.server.test.ts` talks to a small server that drops, hangs and refuses.
- Should 4: the research of another task was in the change. Fixed: it is not part of this commit.
- Minor 5: the timeouts of the library were not recognised, so `get` waited twice. Fixed: they are matched by class.

Two questions the reviewer left to us:

- A server that pauses for more than 30 s while it holds the lock: another one refreshes, and the late one reads the record again when the provider refuses it. The verifier removed a lock during a refresh, and both servers still answered 200. Accepted.
- While the provider is down, requests of one session wait for each other, up to 25 s. Accepted: only that visitor waits, and then gets the 503 page.

## R2, scoped, with requirement 12 in full: must 1, should 1, minor 1

Snapshot: `e1caccc0afb4800e3bab105537b525976f744e03`. All five findings of R1 were addressed. The three below were fixed in one pass; the test of the first one failed before the fix.

- Must 1, new in the fixes of R1: when Redis refused a write, for example because it was full, the write was repeated, and each refusal closed the connection that all requests share. In the reviewer's timed test 50 of 50 reads beside it failed. Fixed: a refusal is reported at once, and the connection stays open.
- Should 2: the guide did not say that a user made by `ACL SETUSER` is lost at a restart, nor how to keep the sessions. Fixed in `docs/redis.md`. Tried on Redis 8.4: with an `aclfile`, `ACL SAVE` and `appendonly yes`, the user and a key are there after a restart.
- Minor 3: Redis 7.0 refuses the access rule because of `+client|setinfo`. The guide says to leave it out there. Tried: the rule without it is accepted by 6.2, 7.0 and 8.4.

Added in the same pass: `READONLY` is the one refusal that still opens a new connection. After a failover the old server becomes a replica and can keep our connection, so writes would fail until a restart of the app. Its test failed first.

After the fixes: `pnpm knip`, `pnpm test`, the Redis e2e run (3 passed) and the main e2e run with Keycloak (110 passed) exit 0.

## R3, scoped, the last round: must 0, should 0, minor 1. Verdict: ship

Snapshot: `10390a6`. The three findings of R2 were addressed. On a full Redis 8.4, with 20 writers and 20 readers for 4 s, the old code failed 729 reads and the new code none of 10,009.

- Minor 1: after a failover an old server can also answer `MASTERDOWN`, and that kept the connection. Fixed after the round, not reviewed again: it is handled like `READONLY`. The test failed first. `LOADING` keeps the connection: it ends by itself, and a replica then answers `READONLY`.

On the final code, after this fix: `pnpm check`, `pnpm knip`, `pnpm test`, the Redis e2e run (3 passed) and the main e2e run with Keycloak (110 passed) exit 0. The outage trial ran on the code of the R3 package, before this fix.

Known and accepted: while the address still leads to a replica, each refused write closes the shared connection, so reads beside it can fail until the failover ends.

## What did not follow the process

- The Redis client was written before its tests. The tests came with the fixes of R1.
- Some guides were edited while the verifier ran.
- The approval of the spec is the coordinator's reading of the owner's words "follow the loop until everything is done". The owner was told and did not object, but never approved the file itself.

## Proof

The verifier ran on the build before the fixes of R1. After them, both e2e suites and the outage trial ran again.

| Requirement                            | Result                                   | Evidence                                                                                                                                                      |
| -------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. `REDIS_URL` is optional and checked | PASS                                     | verifier; `env.server.test.ts`. A real TLS connection was NOT RUN                                                                                             |
| 2. Nothing changes without it          | PASS                                     | 110 e2e tests, Keycloak included, after the fixes                                                                                                             |
| 3. One refresh for all servers         | PASS                                     | verifier: 72 of 72 parallel loads kept the session, one refresh for each burst of 20                                                                          |
| 4. Sign-out wins over a refresh        | PASS                                     | verifier, with a held refresh; the new token was revoked                                                                                                      |
| 5. A copied cookie stops working       | PASS                                     | verifier and `redis.spec.ts`                                                                                                                                  |
| 6. A lost response signs nobody out    | PASS                                     | verifier: the old cookie worked four times                                                                                                                    |
| 7. 60 browser errors for all servers   | PASS                                     | verifier: 60 of 140 accepted; `redis.spec.ts`                                                                                                                 |
| 8. Redis down                          | PASS                                     | verifier, stopped and frozen. After the fixes: 503 after 2 s, cookie kept, works again after a pause, a cut connection and a restart, password not in the log |
| 9. Nothing readable in Redis           | PASS                                     | verifier searched all keys and values                                                                                                                         |
| 10. CI runs both suites                | PASS for the commands, NOT RUN on GitHub | both commands ran here after the fixes: 110 and 3 passed                                                                                                      |
| 11. Guides and debt list               | PASS                                     | verifier; the link test                                                                                                                                       |
| 12. Redis skills and guide             | PASS                                     | skill and link tests; the access rule was tried on Redis 8.4                                                                                                  |

NOT RUN: anything on Vercel.
