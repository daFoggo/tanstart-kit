import { IconChevronLeft, IconInfoCircle } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { ButtonLink } from "@workspace/ui/components/button"
import { FieldDescription, FieldGroup } from "@workspace/ui/components/field"
import { NoScript } from "@workspace/ui/components/no-script"

import { EntryPage } from "@/components/entry-page"
import { env } from "@/env"
import { m } from "@/paraglide/messages"
import { signInOptionsQuery } from "../queries"
import { PasswordForm } from "./password-form"

export function LoginPage({
  returnTo,
  error,
}: {
  returnTo: string
  error: "failed" | "ended" | undefined
}) {
  const { data: options } = useSuspenseQuery(signInOptionsQuery)
  const forms = options.filter(({ kind }) => kind === "password").length

  return (
    <EntryPage
      back={
        <ButtonLink variant="ghost" render={<Link to="/" />}>
          <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
          {m.home_link()}
        </ButtonLink>
      }
      title={m.login_title()}
      lead={env.VITE_APP_TITLE}
    >
      <FieldGroup>
        {error === "ended" && (
          <Alert role="note">
            <IconInfoCircle aria-hidden="true" />
            <AlertDescription>{m.login_ended()}</AlertDescription>
          </Alert>
        )}
        {error === "failed" && <FailureAlert>{m.login_failed()}</FailureAlert>}
        {forms > 0 && (
          <NoScript>
            <Alert role="note">
              <IconInfoCircle aria-hidden="true" />
              <AlertDescription>{m.login_no_script()}</AlertDescription>
            </Alert>
          </NoScript>
        )}
        {options.map(({ id, kind, name }) =>
          kind === "password" ? (
            <PasswordForm
              key={id}
              provider={id}
              submitLabel={
                forms > 1
                  ? m.login_continue({ provider: name })
                  : m.login_title()
              }
              returnTo={returnTo}
            />
          ) : (
            <ButtonLink
              key={id}
              variant="outline"
              href={`/auth/start?${new URLSearchParams({ provider: id, redirect: returnTo }).toString()}`}
            >
              {m.login_continue({ provider: name })}
            </ButtonLink>
          )
        )}
        {import.meta.env.DEV && forms > 0 && (
          <FieldDescription>
            {m.login_demo({
              accounts: "user@example.test, admin@example.test",
              password: "password",
            })}
          </FieldDescription>
        )}
      </FieldGroup>
    </EntryPage>
  )
}
