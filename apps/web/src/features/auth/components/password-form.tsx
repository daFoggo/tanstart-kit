import { useMutation } from "@tanstack/react-query"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { FieldGroup } from "@workspace/ui/components/field"
import { useRef } from "react"
import { z } from "zod/mini"

import { useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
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
  const submitted = useRef({ email: "", password: "" })
  const form = useAppForm({
    defaultValues: { email: "", password: "" },
    validationLogic,
    validators: { onDynamic: z.omit(signInSchema, { provider: true }) },
    onSubmit: () =>
      signIn
        .mutateAsync({ provider, ...submitted.current })
        .catch(() => undefined),
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          signIn.reset()
          submitted.current = form.state.values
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
              <field.PasswordField
                label={m.login_password()}
                showLabel={m.form_show_password()}
                hideLabel={m.form_hide_password()}
                autoComplete="current-password"
              />
            )}
          </form.AppField>
          {signIn.data === false && (
            <FailureAlert>{m.login_rejected()}</FailureAlert>
          )}
          {signIn.isError && (
            <FormError
              error={signIn.error}
              fallback={m.login_failed()}
              unanswered={m.login_failed()}
            />
          )}
          <form.SubmitButton pending={signIn.isPending || signIn.data === true}>
            {submitLabel}
          </form.SubmitButton>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
