# Redis

Redis is optional. It holds what several server instances must share. With one server, leave `REDIS_URL` unset.

## What we keep in it

| Data                        | Key, after the prefix      | Type              | Lifetime                                      | When Redis is down                                                            |
| --------------------------- | -------------------------- | ----------------- | --------------------------------------------- | ----------------------------------------------------------------------------- |
| A session, encrypted        | `session:<hash of its id>` | String            | as long as the refresh token, 30 days at most | 503 on protected pages, [sessions are kept](auth.md#several-server-instances) |
| The lock of a token refresh | `lock:session:<hash>`      | String            | 30 seconds                                    | the refresh counts as failed, the session stays                               |
| Browser errors in a minute  | `browser-errors:<minute>`  | String, a counter | 2 minutes                                     | each process counts for itself                                                |

The prefix is `web:<host of APP_URL>:`, so previews can share one Redis. [Both apps](apps.md#what-both-apps-must-share) use the same one; the dashboard counts its errors under `dashboard-browser-errors`.

It is not a cache for backend data. TanStack Query caches in the browser, and the backend owns its data: a second copy here can go stale, or show one user the data of another.

## Before you add something

1. Is it needed by more than one instance, and may it be lost? If it must not be lost, it belongs in the backend.
2. Add a method with a clear name to `redis` in `packages/core/src/redis.server.ts`. Nothing else imports `@redis/client`.
3. Load the skill `redis-core` to choose the type and the key.

## Rules

- **Every key has a lifetime**, set in the same command or the same `multi`. Without one, a crash leaves a key for good.
- **Decide what happens when Redis is down**, and test it. Our commands fail after 2 seconds.
- **Read and write in one step.** Two instances can act between a `GET` and a `SET`. Use `INCR`, `SET` with `NX` or `XX`, `GETDEL` or a short script.
- **A lock has an owner and a lifetime**, and only the owner removes it. It can still run out while its owner works, so check the data again before you write.
- **Repeat a command only when doing it twice is harmless.** The first try may have worked. `get`, `set` and `replace` are tried once more on a new connection, because Redis or a proxy may have closed the idle one. A command that Redis refuses, for example when it is full, fails at once and leaves the shared connection open. Only `READONLY` and `MASTERDOWN` open a new one: after a failover the old server is a replica. Locks, `GETDEL` and counters are not repeated, and nothing is after a timeout.
- **Encrypt personal data and tokens**, and hash any id that gives access. Never log a value or the URL.
- **No `KEYS`, no large collections, no blocking commands.** All requests of a process share one connection.

The skills `redis-core`, `redis-connections` and `redis-security` come from Redis. Their examples are in Python and Java. Where they differ from this page, this page wins: they store an object as a Hash, but our session is one encrypted text, and they repeat a command after a timeout.

## In production

1. Choose a Redis in the region of the app. We use the normal protocol, so any provider works. Version 6.2 or later is needed for `GETDEL`.
2. Use `rediss://`, which is TLS. Plain `redis://` is only for a private network.
3. Set `maxmemory-policy noeviction`. An evicted session is a signed-out user.
4. Give the app a user of its own that can touch only its keys:

   ```text
   ACL SETUSER web on ><password> ~web:* resetchannels -@all +hello +auth +client|setinfo +client|setname +ping +get +set +getdel +del +eval +multi +exec +incr +expire
   ```

   Redis 7.0 does not know `+client|setinfo`: leave it out there. Then `REDIS_URL` is `rediss://web:<password>@<host>:<port>`.

5. Make the user survive a restart. `ACL SETUSER` alone keeps it in memory: after a restart the app cannot sign in to Redis, and protected pages answer 503. A provider's console usually stores its users. On your own server, start Redis with an `aclfile` and run `ACL SAVE`, or write the same rule as a `user` line in `redis.conf`.
6. Turn on persistence, for example `appendonly yes`, if a restart must not sign everyone out.
7. Set `REDIS_URL` for production. A preview may share it, because the key starts with the host of `APP_URL`; give it another Redis when previews run code you do not trust. The dashboard on Vercel does not start without one. Everyone signs in again once.
8. Check the size. A session takes about 4 KB, so the free 30 MB of Redis Cloud hold about 8,000. That plan allows 30 connections, and each running server instance holds one, and about 100 commands a second. Choose a larger plan before you pass one of these.
9. Watch the memory (over 80 % of the limit), refused connections, and `Redis failed` in our [error log](operations.md#error-log).

## Local and tests

`docker compose up -d --wait` starts one on port 6379. It keeps nothing on disk. Set `REDIS_URL=redis://localhost:6379` in `.env.local` to use it. [How the tests use it](testing.md#two-servers-with-redis).

## Add or remove it

**Add it:** set `REDIS_URL`, in both apps. Nothing else changes.

**Remove it**, when one server is all you will ever run. The two apps then cannot both run on Vercel.

1. Delete `packages/core/src/redis.server.ts` with its test, and its export in `packages/core/package.json`. Run `pnpm remove @redis/client --filter @workspace/core`.
2. Take `store: redis` and its import out of `packages/auth/src/instance.server.ts`, and `REDIS_URL` out of `packages/core/src/env.server.ts` and `apps/web/.env.example`.
3. In `packages/core/src/request/browser-errors.server.ts`, count in the process only and drop the counter name, also in both `routes/api/browser-errors.ts`.
4. Delete `requireRedisOnVercel` from `packages/auth/src/instance.server.ts`, the `VERCEL` variable from `packages/auth/src/env.server.ts`, and the two calls. Keep `import "@workspace/auth/instance"` in the `src/env.server.ts` of both apps, which checks the settings when a server starts. The check of the dashboard then asks for `WEB_ORIGIN` alone.
5. Delete the Redis cases in the tests of these files. `packages/core/src/errors/__tests__/report-error.test.ts` still passes the counter name: take it out there too.
6. Delete `apps/web/e2e/redis.spec.ts`, its servers in `apps/web/playwright.config.ts` and `secondWeb` in `e2e/helpers/ports.ts`, and what depends on `isRedis`, the `redis` service and the `tanstart-once` realm in `compose.yaml`, its file `apps/web/scripts/keycloak-realm-once.json`, and the `E2E_REDIS` step in `.github/workflows/ci.yml`.
7. Delete the three `redis-*` skills, their links in `.claude/skills`, their entries in `skills-lock.json` and the Redis entry in `.claude/sdlc.json`.
8. Delete this guide, then run `pnpm exec vp check --fix`, `pnpm check` and `pnpm test`. The tests name the links, paths and lessons that still point at Redis. They do not see plain text about Redis, which stays in other guides, `README.md` and the `verify-web` skill. This lists it:

   ```bash
   git grep -n -i redis -- README.md docs .agents/skills ':!docs/sdlc'
   ```
