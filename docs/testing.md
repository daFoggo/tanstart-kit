# Testing

Write the failing test first for new logic and for every bug. Copy, configuration and styling need none.

## What to test where

| What                                         | Where                                | Run             |
| -------------------------------------------- | ------------------------------------ | --------------- |
| Schemas, parsing, calculations               | `__tests__/<file>.test.ts` beside it | `pnpm test`     |
| Session and provider logic                   | `__tests__/` in `packages/auth/src/` | `pnpm test`     |
| Pages, redirects, cookies, two users at once | `apps/web/e2e/`                      | `pnpm test:e2e` |
| Lint rules, links in these guides            | `tooling/__tests__/`                 | `pnpm test`     |

E2E tests run against the production server on port 4173 and start their own fake backend on 4174. Pass a name to run one file: `pnpm --filter web exec playwright test auth`.

Wait for something visible, never for a fixed time. A page is ready for input when its submit button is enabled.

Playwright stops when one of these ports is taken, so that it never tests an old build. End the other process first.

## The fake backend

`pnpm --filter web dev:api` starts a fake backend. Any email signs in with the password `password`, and these behave differently:

| Email                    | Behavior                                                                      |
| ------------------------ | ----------------------------------------------------------------------------- |
| `short@example.test`     | the access token is about to expire, so each request refreshes it             |
| `revoked@example.test`   | the same, and the backend refuses the refresh                                 |
| `growing@example.test`   | the same as `short@`, and each refresh returns a token 3000 characters longer |
| `blocked@example.test`   | the API refuses the access token                                              |
| `forbidden@example.test` | the API answers 403                                                           |
| `down@example.test`      | the API answers 500                                                           |
| `gone@example.test`      | the API answers 404                                                           |
| `busy…@example.test`     | the API answers 503 once for each account, then works                         |
| `admin@example.test`     | has the role `admin`                                                          |

It also serves 35 projects for `/projects`. A new one is kept for the account that made it. A name that exists gets 409 with a `code`, and a name with a `/` gets a 422.

A new feature adds its endpoints to `apps/web/scripts/fake-backend.ts`.

## Keycloak

The test realm accepts redirects to ports 3000 and 4173 only, so leave `E2E_PORT` unset for these tests.

`docker compose up -d --wait` starts a local one: user `lan`, password `password`. `E2E_KEYCLOAK=1 pnpm test:e2e` includes its tests, and CI always does.
