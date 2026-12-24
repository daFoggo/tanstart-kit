import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { z } from "zod/mini"

import { useAppForm, validationLogic } from "@/components/form"
import { m } from "@/paraglide/messages"
import { signInMutation } from "../queries"
import { signInSchema } from "../schemas"

export function PasswordForm({
  provider,
  submitLabel,
  returnTo,
}: {
  provider: string
  submitLabel: string
  returnTo: string
}) {
  const signIn = useMutation(signInMutation(returnTo))
  const hydrated = useHydrated()
  const nextPageIsLoading = signIn.data === true
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic,
    validators: { onDynamic: z.omit(signInSchema, { provider: true }) },
    onSubmit: ({ value }) => {
      signIn.mutate({ provider, ...value })
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          signIn.reset()
        }}
      >
        <FieldGroup>
          <form.AppField name="email">
            {(field) => (
              <field.TextField
                label={m.login_email()}
                type="email"
                autoComplete="username"
              />
            )}
          </form.AppField>
          <form.AppField name="password">
            {(field) => (
              <field.TextField
                label={m.login_password()}
                type="password"
                autoComplete="current-password"
              />
            )}
          </form.AppField>
          <Button
            type="submit"
            disabled={!hydrated || signIn.isPending || nextPageIsLoading}
          >
            {submitLabel}
          </Button>
          {signIn.data === false && <p role="alert">{m.login_rejected()}</p>}
          {signIn.isError && <p role="alert">{m.login_failed()}</p>}
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
