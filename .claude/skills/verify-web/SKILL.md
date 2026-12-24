---
name: verify-web
description: Checks a change in the running web app, the way a user meets it. Use after changing a page, a route, a server function or sign-in in apps/web, when asked to run, open or screenshot the app, and when verifying a spec.
---

# Verify the web app

A passing test suite does not show that the page works. Open what you changed, use it, then report what you saw.

## Launch

1. Check whether the app already runs: `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/`. Reuse it on 200, and leave it running.
2. Otherwise start `pnpm dev`. It needs `apps/web/.env.local`; if that is missing, copy `.env.example`. Do not print or overwrite an existing one.
3. For anything behind sign-in, start the backend: `pnpm --filter web dev:api`. It is up when `http://localhost:4100` answers, even with 404.
4. For Keycloak: `docker compose up -d --wait`. Sign in as `lan`, password `password`.

A 500 on every page means a missing variable. The server log names it.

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
| Home | `/` | heading, button |
| Theme | footer, any page | the choice survives a reload; System follows the OS; no flash |
| Language | footer, any page | the same page at `/vi/…`, all text and `<html lang>` change; sign-in returns in that language |
| Search engines | `/`, `/vi/`, `/sitemap.xml`, `/robots.txt` | canonical and `hreflang` use `APP_URL`; `/login` is `noindex` |
| Not found | any unknown URL | status 404, heading "Page not found", link home |
| Display name | `/preferences` | a saved name survives a reload; a second browser does not see it; a toast confirms it; an empty name shows an error at the field and gets the focus |
| Project list | `/projects` as any user, fake backend only | search, sort and page change the URL; Back returns, and the search box matches the list; `?page=99` opens the last page |
| New project | `/projects`, below the table | a new name appears in the list; `Project 01` and `a/b` show an error at the field, and can be corrected |
| Password sign-in | `/login` | any email with `password`; a wrong password shows one general message |
| Keycloak sign-in | `/login`, "Continue with Keycloak" | returns to the page that asked for it |
| Protected page | `/account` | a guest goes to `/login` and comes back after sign-in |
| Session refresh | `/account` as `short@example.test` | five parallel loads stay signed in |
| No access | `/account` as `forbidden@example.test` | status 403, a way home, sign-out still works |
| Backend down | `/account` as `down@example.test` | "Try again" |
| Backend busy | `/account` as `busy-<anything>@example.test` | status 503, "The service is unavailable"; "Try again" opens the page |
| Missing thing | `/account` as `gone@example.test` | status 404, "Page not found" |
| Health | `/api/health` | 200, `{"ok":true}` |
| Session end | `/account` as `revoked@` or `blocked@example.test` | back to `/login`, cookie gone |
| Sign out | user bar | `/account` asks for sign-in again |
| Read failure | go offline, open `/preferences` from `/` | "Try again" recovers |

## Report

Give each check as PASS, FAIL or NOT RUN, with the URL and what you saw. Attach a screenshot when the look changed. Stop only the processes you started.
