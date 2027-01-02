---
name: verify-web
description: Checks a change in the running web app, the way a user meets it. Use after changing a page, a route, a server function or sign-in in an app, when asked to run, open or screenshot the app, and when verifying a spec.
---

# Verify the web app

A passing test suite does not show that the page works. Open what you changed, use it, then report what you saw.

## Launch

1. Check whether the app already runs: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. Reuse it on 200, and leave it running.
2. Otherwise start `pnpm dev`. It needs `apps/web/.env.local`; if that is missing, copy `.env.example`. Do not print or overwrite an existing one.
3. For anything behind sign-in, take the `#` off `FASTAPI_AUTH_URL`, `SESSION_SECRET` and `API_BASE_URL` in that file. The dashboard reads `apps/dashboard/.env.local`; if that is missing, copy web's file, then add `WEB_ORIGIN=http://localhost:3000` or `REDIS_URL`. Then start the backend: `pnpm --filter web dev:api`. It is up when `http://localhost:4100` answers, even with 404.
4. For Keycloak: `docker compose up -d --wait`. Sign in as `lan`, password `password`.

Without a provider every visitor is a guest. A 500 on every page means a setting that an integration requires. The server log names it.

## Drive

Use the browser tools you have, or write a Playwright test in `apps/web/e2e` when the check is worth keeping. Wait for a visible state, never for a fixed time.

For each page you changed:

1. Load the URL directly, so the server renders it. Then reach it by a link, so the client does.
2. Do what the user does, including one wrong input.
3. Read the browser console and the server log. Both must be free of errors.
4. For personal data, repeat as a second user and confirm that nothing of the first is left.

## Feature map

Update a row when a change adds or alters a feature.

| Feature | Where | What to check |
| --- | --- | --- |
| Landing | `/` | a guest gets "Sign in"; signed in, "Open dashboard" and "Sign out" |
| Theme | landing, sign-in, sidebar, preferences | the choice survives a reload and holds in both apps; System follows the OS; no flash |
| Language | landing, sign-in, sidebar, preferences | the same page at `/vi/…` or `/dashboard/vi/…`, all text and `<html lang>` change; sign-in returns in that language |
| Search engines | `/`, `/vi/`, `/sitemap.xml`, `/robots.txt` | canonical and `hreflang` use `APP_URL`; `/login` is `noindex` |
| Not found | any unknown URL | status 404, heading "Page not found", link home |
| Display name | `/dashboard/preferences` | the overview greets with it, also after a reload; empty uses the name of the account; a toast confirms it; 51 characters show an error at the field; signing out removes it |
| Project list | `/dashboard/projects` as any user, fake backend only | search, sort and page change the URL; Back returns, and the search box matches the list; `?page=99` opens the last page; a search without a match offers "Clear search" |
| New project | `/dashboard/projects`, the button beside the title | the dialog closes and the new name leads the full list; `Project 01` and `a/b` show an error at the field, and can be corrected |
| Password sign-in | `/login` | any email with `password`; a wrong password shows one general message |
| Keycloak sign-in | `/login`, "Continue with Keycloak" | our look, language and theme on Keycloak's page; returns to the page that asked for it |
| Keycloak registration, password reset | links on Keycloak's sign-in page; mail at `http://localhost:8025` | the mail and the pages follow the language |
| Keycloak sign-out | landing, or the account menu of the dashboard | ends on `/login`; the next sign-in asks for the password |
| Protected page | `/dashboard/account` | a guest goes to `/login` and comes back after sign-in |
| Session refresh | `/dashboard/account` as `short@example.test` | five parallel loads stay signed in |
| No access | `/dashboard/account` as `forbidden@example.test` | status 403, a way home, sign-out still works |
| Backend down | `/dashboard/account` as `down@example.test` | "Something went wrong", "Try again", a link home, and a reference that is the `requestId` of a line in the server log |
| Backend busy | `/dashboard/account` as `busy-<anything>@example.test` | status 503, "The service is unavailable"; "Try again" opens the page |
| Missing thing | `/dashboard/account` as `gone@example.test` | status 404, "Page not found" |
| Health | `/api/health` | 200, `{"ok":true}` |
| Session end | `/dashboard/account` as `revoked@` or `blocked@example.test` | back to `/login`, which says that the session has ended; cookie gone |
| Redis down | with `REDIS_URL` set, stop Redis, open `/dashboard/account` | status 503, "The service is unavailable", still signed in once Redis is back; `/` works |
| Overview | `/dashboard`, `/dashboard/vi`, needs `DASHBOARD_ORIGIN` | a greeting, "New project", the five newest projects and the link to all of them; as `no-list@example.test` only the projects fail; as `no-projects@` the link is gone, as `refused@` the button too |
| Sidebar | any dashboard page | folding survives a reload; a sheet below 768 px, and in wider windows when the text of the browser is larger; the account menu has the way to web and sign-out |
| Shared sign-in | `/dashboard/account` | a guest signs in on web and comes back; signing out in either app ends both |
| Second tab | sign in as someone else in another tab, then return to the first | the first shows the new person and nothing of the previous one, unsaved text included |
| Unknown address | `/dashboard/nope` | signed in, a 404 inside the menu; a guest gets a plain 404 |
| Account | `/dashboard/account` | name, email, how you signed in, and roles |
| Users | `/dashboard/users` | `admin@example.test` finds it in the sidebar, ten to a page; any other user has no link and gets 403 with the name of the role |
| Sign out | landing, or the account menu of the dashboard | `/dashboard/account` asks for sign-in again |
| No connection | go offline, open a page you have not opened yet from the sidebar | "Could not reach the service" has the focus and is the title of the tab; "Try again" recovers |
| Failed write | `/dashboard/projects`, a new project named `forbidden`, `unavailable` or `broken`; then any name while offline | a different message for each; the text stays in the field; nothing is sent later by itself |
| Session ends during a write | `/dashboard/projects?page=2`, a new project named `signed out` | sign-in returns to the same page of the list |
| Malformed URL | `/%` and `/vi/%`, a production build only | status 400, a page in the language of the URL and the theme of the cookie |

## Report

Give each check as PASS, FAIL or NOT RUN, with the URL and what you saw. Attach a screenshot when the look changed. Stop only the processes you started.
