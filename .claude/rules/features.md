---
paths:
  - "apps/web/src/features/**"
  - "apps/web/src/routes/**"
---

# Features and routes: rules lint cannot check

Source of truth: `docs/project-structure.md`.

- Add `requireSession` to every server function that needs a user. Anyone can call it directly; `beforeLoad` only controls what the user sees.
- Validate the input of every server function with `.validator(schema)`. Treat cookies and headers as input too.
- Send `Cache-Control: private, no-store` with any response that depends on the visitor.
- Give search params with defaults `stripSearchParams`, or every visit redirects.
- Return the `invalidateQueries` promise from a mutation's `onSuccess`.
