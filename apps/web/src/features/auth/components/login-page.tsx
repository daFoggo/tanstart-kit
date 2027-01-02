import { IconInfoCircle } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { PageName } from "@workspace/core/components/page-heading"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { FieldDescription, FieldGroup } from "@workspace/ui/components/field"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { cn } from "@workspace/ui/lib/utils"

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
    <EntryPage>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <PageName>{m.login_title()}</PageName>
          </CardTitle>
          <CardDescription>{env.VITE_APP_TITLE}</CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {options.length === 0 && (
              <Alert role="note" className="border-0 p-0">
                <IconInfoCircle aria-hidden="true" />
                <AlertDescription>
                  {m.login_not_set_up()}
                  {import.meta.env.DEV &&
                    ` ${m.login_set_up_guide({ file: "docs/auth.md" })}`}
                </AlertDescription>
              </Alert>
            )}
            {error === "ended" && options.length > 0 && (
              <Alert role="note" className="border-0 p-0">
                <IconInfoCircle aria-hidden="true" />
                <AlertDescription>{m.login_ended()}</AlertDescription>
              </Alert>
            )}
            {error === "failed" && options.length > 0 && (
              <FailureAlert>{m.login_failed()}</FailureAlert>
            )}
            {forms > 0 && (
              <noscript>
                <Alert role="note" className="border-0 p-0">
                  <IconInfoCircle aria-hidden="true" />
                  <AlertDescription>{m.login_no_script()}</AlertDescription>
                </Alert>
              </noscript>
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
                <a
                  key={id}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-auto min-h-8 py-1 whitespace-normal"
                  )}
                  href={`/auth/start?${new URLSearchParams({ provider: id, redirect: returnTo }).toString()}`}
                >
                  {m.login_continue({ provider: name })}
                </a>
              )
            )}
            {import.meta.env.DEV && forms > 0 && (
              <FieldDescription className="wrap-anywhere">
                {m.login_demo({
                  accounts: "user@example.test, admin@example.test",
                  password: "password",
                })}
              </FieldDescription>
            )}
          </FieldGroup>
        </CardContent>
      </Card>
      <Link to="/" className={cn(buttonVariants({ variant: "link" }))}>
        {m.home_link()}
      </Link>
    </EntryPage>
  )
}
