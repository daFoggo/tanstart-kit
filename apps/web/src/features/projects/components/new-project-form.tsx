import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"

import { fieldErrors, useAppForm, validationLogic } from "@/components/form"
import { m } from "@/paraglide/messages"
import { createProjectMutation } from "../queries"
import { newProjectSchema } from "../schemas"

const rejected = (error: unknown) =>
  fieldErrors(error, { name: { name_taken: m.projects_name_taken() } })

export function NewProjectForm() {
  const create = useMutation(createProjectMutation)
  const hydrated = useHydrated()
  const form = useAppForm({
    defaultValues: { name: "" },
    validationLogic,
    validators: {
      onDynamic: newProjectSchema,
      onSubmitAsync: async ({ value, formApi }) => {
        try {
          await create.mutateAsync(value)
        } catch (error) {
          const fields = rejected(error)
          return fields && { fields }
        }
        // why: the visitor may have typed the next name in the meantime
        if (formApi.state.values.name === value.name) formApi.reset()
        toast.add({ type: "success", title: m.projects_created() })
        return undefined
      },
    },
  })

  return (
    <section className="flex max-w-xs flex-col gap-4">
      <h2 className="font-medium">{m.projects_new()}</h2>
      <form.AppForm>
        <form.Form
          onSubmitCapture={() => {
            create.reset()
          }}
        >
          <FieldGroup>
            <form.AppField name="name">
              {(field) => <field.TextField label={m.projects_name()} />}
            </form.AppField>
            <Button type="submit" disabled={!hydrated || create.isPending}>
              {m.projects_create()}
            </Button>
          </FieldGroup>
        </form.Form>
      </form.AppForm>
      {create.isError && !rejected(create.error) && (
        <p role="alert">{m.projects_create_failed()}</p>
      )}
    </section>
  )
}
