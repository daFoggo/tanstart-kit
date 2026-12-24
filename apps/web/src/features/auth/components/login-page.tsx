import { useSuspenseQuery } from "@tanstack/react-query"
import { buttonVariants } from "@workspace/ui/components/button"

import { signInOptionsQuery } from "../queries"
import { PasswordForm } from "./password-form"

export function LoginPage({
  returnTo,
  failed,
}: {
  returnTo: string
  failed: boolean
}) {
  const { data: options } = useSuspenseQuery(signInOptionsQuery)

  return (
    <main className="flex max-w-xs flex-col gap-4 p-6 text-sm">
      <h1 className="font-medium">Sign in</h1>
      {failed && <p role="alert">Could not sign in. Try again.</p>}
      {options.map(({ id, kind, name }) =>
        kind === "password" ? (
          <PasswordForm key={id} provider={id} returnTo={returnTo} />
        ) : (
          // A page load, not a <Link>: the server answers with the provider's address.
          <a
            key={id}
            href={`/auth/start?${new URLSearchParams({ provider: id, redirect: returnTo }).toString()}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Continue with {name}
          </a>
        )
      )}
    </main>
  )
}
