import { useSuspenseQuery } from "@tanstack/react-query"
import { buttonVariants } from "@workspace/ui/components/button"

import { m } from "@/paraglide/messages"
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
  const forms = options.filter(({ kind }) => kind === "password").length

  return (
    <main className="flex max-w-xs flex-col gap-4 p-6 text-sm">
      <h1 className="font-medium">{m.login_title()}</h1>
      {failed && <p role="alert">{m.login_failed()}</p>}
      {options.map(({ id, kind, name }) =>
        kind === "password" ? (
          <PasswordForm
            key={id}
            provider={id}
            submitLabel={
              forms > 1 ? m.login_continue({ provider: name }) : m.login_title()
            }
            returnTo={returnTo}
          />
        ) : (
          // why: not a <Link>, the server redirects to the provider's site
          <a
            key={id}
            href={`/auth/start?${new URLSearchParams({ provider: id, redirect: returnTo }).toString()}`}
            className={buttonVariants({ variant: "outline" })}
          >
            {m.login_continue({ provider: name })}
          </a>
        )
      )}
    </main>
  )
}
