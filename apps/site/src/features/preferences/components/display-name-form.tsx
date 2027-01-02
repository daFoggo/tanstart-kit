import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"
import { deepEqual } from "@tanstack/react-router"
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
  const client = useQueryClient()
  const nameIsCurrent = () =>
    client.getQueryState(displayNameQuery.queryKey)?.status !== "error"
  const submitted = useRef({ name: "" })
  const form = useAppForm({
    defaultValues: { name: name ?? "" },
    validationLogic,
    validators: { onDynamic: z.object({ name: displayNameSchema }) },
    listeners: {
      // why: a touched form ignores a name that changes later, and leaving the field touches it, https://tanstack.com/form/latest/docs/framework/react/guides/basic-concepts
      onBlur: ({ formApi }) => {
        if (
          formApi.state.isDefaultValue &&
          !formApi.state.isSubmitting &&
          !save.isPending &&
          nameIsCurrent()
        ) {
          formApi.reset()
        }
      },
    },
    onSubmit: () =>
      save
        .mutateAsync(submitted.current.name, {
          onSuccess: () => {
            if (
              nameIsCurrent() &&
              deepEqual(form.state.values, submitted.current)
            ) {
              form.reset(submitted.current)
            }
            toast.add({ type: "success", title: m.preferences_saved() })
          },
        })
        .catch(() => undefined),
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          save.reset()
          submitted.current = form.state.values
        }}
      >
        <Card>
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
