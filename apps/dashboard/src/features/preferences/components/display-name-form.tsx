import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useRef } from "react"
import { z } from "zod/mini"

import { useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { displayNameQuery, saveDisplayNameMutation } from "../queries"
import { displayNameSchema } from "../schemas"

export function DisplayNameForm() {
  const { data: name } = useSuspenseQuery(displayNameQuery)
  const save = useMutation(saveDisplayNameMutation)
  const submitted = useRef({ name: "" })
  const form = useAppForm({
    defaultValues: { name: name ?? "" },
    validationLogic,
    validators: { onDynamic: z.object({ name: displayNameSchema }) },
    onSubmit: () => {
      save.mutate(submitted.current.name, {
        onSuccess: () => {
          toast.add({ type: "success", title: m.preferences_saved() })
        },
      })
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          save.reset()
          submitted.current = form.state.values
        }}
      >
        <Card className="max-w-2xl">
          <CardContent>
            <FieldGroup>
              <form.AppField name="name">
                {(field) => (
                  <field.TextField
                    label={m.preferences_name()}
                    hint={m.preferences_name_hint()}
                    autoComplete="nickname"
                  />
                )}
              </form.AppField>
              {save.isError && (
                <FormError
                  error={save.error}
                  fallback={m.preferences_save_failed()}
                  unanswered={m.preferences_save_failed()}
                />
              )}
              <Field orientation="horizontal">
                <form.SubmitButton pending={save.isPending}>
                  {m.preferences_save()}
                </form.SubmitButton>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
