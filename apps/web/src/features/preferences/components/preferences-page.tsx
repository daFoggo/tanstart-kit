import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { z } from "zod/mini"

import { useAppForm, validationLogic } from "@/components/form"
import { m } from "@/paraglide/messages"
import { saveDisplayNameMutation, displayNameQuery } from "../queries"
import { displayNameSchema } from "../schemas"

export function PreferencesPage() {
  const { data: name } = useSuspenseQuery(displayNameQuery)
  const shownName = name ?? m.preferences_guest()
  const save = useMutation(saveDisplayNameMutation)
  const hydrated = useHydrated()
  const form = useAppForm({
    defaultValues: { name: shownName },
    validationLogic,
    validators: { onDynamic: z.object({ name: displayNameSchema }) },
    onSubmit: ({ value }) => {
      save.mutate(value.name, {
        onSuccess: () => {
          toast.add({ type: "success", title: m.preferences_saved() })
        },
      })
    },
  })

  return (
    <main className="flex flex-col gap-4 p-6 text-sm">
      <h1 className="font-medium">
        {m.preferences_hello({ name: shownName })}
      </h1>
      <form.AppForm>
        <form.Form
          className="max-w-xs"
          onSubmitCapture={() => {
            save.reset()
          }}
        >
          <FieldGroup>
            <form.AppField name="name">
              {(field) => <field.TextField label={m.preferences_name()} />}
            </form.AppField>
            <Button type="submit" disabled={!hydrated || save.isPending}>
              {m.preferences_save()}
            </Button>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
      {save.isError && <p role="alert">{m.preferences_save_failed()}</p>}
    </main>
  )
}
