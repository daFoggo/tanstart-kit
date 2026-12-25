# Intent: security and operations

Author: the repo owner. Status: accepted.
Source: conversation of 2026-12-24, "Làm đợt 1" (phase 1 of the audit against `next-foundry`). Record: none

## Problem

The base can sign users in, but an app built on it could not go live safely. A script injected into a page would run. When a server function fails, nobody learns why. Nothing tells a monitor that the server is up. A user who lacks permission sees the same error screen as an outage. Nobody is told when a dependency has a fix.

## Proposed outcome

- The browser refuses scripts and styles that we did not send.
- Every server error leaves one log line that says where it happened, without tokens or personal data.
- A monitor can ask one address whether the server is up.
- A user without permission sees a 403 page that says so.
- Dependency updates arrive as weekly pull requests that CI checks.

## Affected users and systems

Every page of `apps/web`, `packages/auth` (roles), the Vercel deployment, the GitHub repository.

## Constraints

- Follow TanStack Start, not the Next.js solutions of `next-foundry`.
- The backend is a separate service and stays the authority on permissions.
- Nothing is pushed or deployed until the owner says so.
- Out of scope: Sentry, rate limits, languages, SEO, the theme switch.

## Open questions

None that change the direction. The spec lists what still has to be tried.
