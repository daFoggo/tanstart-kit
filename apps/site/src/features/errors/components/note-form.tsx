import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { validationLogic } from "@workspace/core/form/create-app-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldGroup, FieldTitle } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useRef } from "react"

import { useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { sendNoteMutation } from "../queries"
import { noteAnswerSchema, noteSchema } from "../schemas"
import type { Note } from "../schemas"

const empty: Note = { text: "", answer: "forbidden" }

const answers = {
  forbidden: m.errors_refused,
  broken: m.errors_broken,
  unavailable: m.errors_unanswered,
  saved: m.errors_saved,
}

export function NoteForm() {
  const send = useMutation(sendNoteMutation)
  const submitted = useRef(empty)
  const hydrated = useHydrated()
  const form = useAppForm({
    defaultValues: empty,
    validationLogic,
    validators: { onDynamic: noteSchema },
    onSubmit: () =>
      send
        .mutateAsync(submitted.current, {
          onSuccess: () => {
            toast.add({ type: "success", title: m.errors_sent() })
          },
        })
        .catch(() => undefined),
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          send.reset()
          submitted.current = form.state.values
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{m.errors_write()}</h2>
            </CardTitle>
            <CardDescription>{m.errors_write_text()}</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <form.AppField name="text">
                {(field) => (
                  <field.TextField label={m.errors_note()} autoComplete="off" />
                )}
              </form.AppField>
              <form.AppField name="answer">
                {(field) => (
                  <Field>
                    <FieldTitle>{m.errors_answer()}</FieldTitle>
                    <ToggleGroup
                      aria-label={m.errors_answer()}
                      variant="outline"
                      spacing={2}
                      className="flex-wrap"
                      disabled={!hydrated}
                      value={[field.state.value]}
                      onValueChange={([value]) => {
                        if (value) {
                          field.handleChange(noteAnswerSchema.parse(value))
                        }
                      }}
                    >
                      {noteAnswerSchema.options.map((answer) => (
                        <ToggleGroupItem
                          key={answer}
                          value={answer}
                          className="h-auto min-h-8 max-w-full whitespace-normal"
                        >
                          {answers[answer]()}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </Field>
                )}
              </form.AppField>
              {send.isError && (
                <FormError
                  error={send.error}
                  fallback={m.errors_send_failed()}
                />
              )}
              <Field orientation="horizontal">
                <form.SubmitButton pending={send.isPending}>
                  {m.errors_send()}
                </form.SubmitButton>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
