import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { Frame } from "@workspace/ui/components/frame"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Page } from "@workspace/ui/components/page"
import { toast } from "@workspace/ui/components/toast"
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
      <Frame>
        <DraftForm />
        <Item variant="panel">
          <ItemContent>
            <ItemTitle>Theme</ItemTitle>
          </ItemContent>
          <ItemActions className="flex-wrap">
            <ThemeSwitch showNames />
          </ItemActions>
        </Item>
        <Item variant="panel">
          <ItemContent>
            <ItemTitle>Language</ItemTitle>
          </ItemContent>
          <ItemActions>
            <LanguageSwitch showNames />
          </ItemActions>
        </Item>
      </Frame>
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
    onSubmit: () => {
      save.mutate(submitted.current.name, {
        onSuccess: () => {
          toast.add({ type: "success", title: "Saved" })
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
