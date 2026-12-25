# Sign-in

The browser never sees a token. It holds an encrypted `httpOnly` cookie, and server functions call the backend with the token inside. `sessionMiddleware` in `src/start.ts` opens the session once per request and refreshes the token when it is about to expire.

## Protect data

Add `.middleware([requireSession])` from `@/lib/session` to every server function that needs a user. The handler gets `context.session`.

This is the only protection. Anyone can call a server function without opening the page, and `beforeLoad` only controls what the user sees. Being signed in is not permission either: when the input names a record, let the backend check that it belongs to this user.

## Require a role

```ts
export const deleteNote = createServerFn({ method: "POST" }).middleware([
  requireRole("admin"),
])
```

`requireRole` from `@/lib/session` includes `requireSession`. Another user gets the page **You do not have access**, with status 403.

`user.roles` holds what the provider reports: `roles` in the FastAPI `user_info`, or the realm roles in Keycloak. It is read at sign-in, so a role you take away stays until the user signs in again. The backend must therefore check the role too; its 403 shows the same page.

## Protect a page

Put its route under `routes/_authed/`. Guests go to `/login` and come back afterwards. The user is in the route context as `user`; elsewhere, read `currentUserQuery` from `features/auth/queries.ts`.

## Call the backend

In the feature's `server.ts`:

```ts
export function readProfile(session: { accessToken: string }) {
  return api(session, "/users/me", profileSchema)
}
```

`api` from `@/lib/api.server` adds the token, gives up after 10 seconds, and validates the answer. For a write, pass `{ method: "POST", json: data }`. For data that needs no user, pass `null` instead of the session, and no token is sent.

It throws an `ApiError`: 503 when the backend cannot be reached, 502 when the answer does not match the schema, and otherwise the backend's own status. A 401 ends the session, and a 404 on a `GET` shows the 404 page.

The error also has the `code` and the names of the rejected fields, from these two formats: `errors: [{ field }]`, and FastAPI's `detail: [{ loc }]`. When your backend uses another one, change `problemSchema` in `api.server.ts`.

`profileSchema` is an example: match it to what your `GET /users/me` returns.

Sign-in and sign-out load a new page instead of navigating in the browser. That drops everything cached for the previous user.

## Add a provider

Providers are listed in `src/lib/auth.server.ts`. Each is on when its variables are set, and several can be on at once. To add one:

1. Write `packages/auth/src/providers/<name>.server.ts`. It returns a `PasswordProvider` or a `RedirectProvider`. The app imports it as `@workspace/auth/providers/<name>`.
2. Add its variables to `src/env.server.ts` and `.env.example`. Also add them to the check in `env.server.ts` that at least one provider is set, or the app refuses to start with only the new one.
3. List it in `src/lib/auth.server.ts`. Sessions store the id you give it, so renaming the id signs its users out.

With one password provider the button says **Sign in**. With more, each button has the `name` of its provider, so give each one a name that users know.

Give each app its own `cookieName`.

Throw `AuthRejected` from a provider only when the answer is a final no. Any other error counts as an outage, which keeps the session.

## Keycloak

**On more than one server instance, Vercel included:** when the realm has _Revoke Refresh Token_ on, set _Refresh Token Max Reuse_ to 5. With 0, two instances that refresh at the same moment sign the user out.

## Keep the CSRF check

Keep `createCsrfMiddleware` in `src/start.ts`. Start adds this check by itself only when that file does not exist. Without it, another site can post to our server functions with the visitor's cookie.
