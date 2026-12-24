import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { signInMutation } from "../queries"

export function PasswordForm({
  provider,
  returnTo,
}: {
  provider: string
  returnTo: string
}) {
  const signIn = useMutation(signInMutation(returnTo))
  const hydrated = useHydrated()
  const accepted = signIn.data === true // the next page is loading

  return (
    <form
      method="post"
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const email = form.get("email")
        const password = form.get("password")
        if (typeof email === "string" && typeof password === "string") {
          signIn.mutate({ provider, email, password })
        }
      }}
    >
      <label htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={254}
        className="rounded-md border px-2 py-1"
      />
      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        maxLength={128}
        className="rounded-md border px-2 py-1"
      />
      <Button
        type="submit"
        disabled={!hydrated || signIn.isPending || accepted}
      >
        Sign in
      </Button>
      {signIn.data === false && (
        <p role="alert">The email or password is wrong.</p>
      )}
      {signIn.isError && <p role="alert">Could not sign in. Try again.</p>}
    </form>
  )
}
