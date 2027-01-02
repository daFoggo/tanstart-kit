import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup, FieldTitle } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { Page } from "@workspace/ui/custom/page"
import { useRef } from "react"
import { z } from "zod/mini"

import { useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { LanguageSwitch } from "@/components/language-switch"
import { ThemeSwitch } from "@/components/theme-switch"
import { draftQuery, saveDraftMutation } from "../probe/queries"
import { draftSchema } from "../probe/schemas"

export const Route = createFileRoute("/_authed/probe-form")({
  loader: async ({ context }) => {
    await context.queryClient.query(draftQuery)
  },
  head: () => ({ meta: [{ title: "Probe form" }] }),
  component: ProbeForm,
})

function ProbeForm() {
  return (
    <Page data-marker="probe-page">
      <PageHeading title="Probe form" />
      <DraftForm />
      <Card>
        <CardContent>
          <FieldGroup>
            <Field orientation="responsive" className="flex-wrap">
              <FieldTitle>Theme</FieldTitle>
              <ThemeSwitch showNames />
            </Field>
            <Field orientation="responsive">
              <FieldTitle>Language</FieldTitle>
              <LanguageSwitch showNames />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </Page>
  )
}

function DraftForm() {
  const { data: draft } = useSuspenseQuery(draftQuery)
  const save = useMutation(saveDraftMutation)
  const submitted = useRef({ name: draft })
  const form = useAppForm({
    defaultValues: { name: draft },
    validationLogic,
    validators: { onDynamic: z.object({ name: draftSchema }) },
    onSubmit: () =>
      save
        .mutateAsync(submitted.current.name, {
          onSuccess: () => {
            toast.add({ type: "success", title: "Saved" })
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
                    label="Display name"
                    autoComplete="nickname"
                  />
                )}
              </form.AppField>
              {save.isError && (
                <FormError
                  error={save.error}
                  fallback="Could not save. Try again."
                  unanswered="Could not save. Try again."
                />
              )}
              <Field orientation="horizontal">
                <form.SubmitButton pending={save.isPending}>
                  Save
                </form.SubmitButton>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
