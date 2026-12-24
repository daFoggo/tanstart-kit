import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { m } from "@/paraglide/messages"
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
  const nextPageIsLoading = signIn.data === true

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
      <label htmlFor="email">{m.login_email()}</label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={254}
        className="rounded-md border px-2 py-1"
      />
      <label htmlFor="password">{m.login_password()}</label>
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
        disabled={!hydrated || signIn.isPending || nextPageIsLoading}
      >
        {m.login_title()}
      </Button>
      {signIn.data === false && <p role="alert">{m.login_rejected()}</p>}
      {signIn.isError && <p role="alert">{m.login_failed()}</p>}
    </form>
  )
}
