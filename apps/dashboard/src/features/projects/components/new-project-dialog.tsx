import { useMutation } from "@tanstack/react-query"
import type { UseMutationResult } from "@tanstack/react-query"
import { deepEqual, useHydrated, useNavigate } from "@tanstack/react-router"
import { IconPlus } from "@tabler/icons-react"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useRef, useState } from "react"

import { validationLogic } from "@workspace/core/form/create-app-form"
import { isUnanswered } from "@workspace/core/form/failure-text"
import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { createProjectMutation } from "../queries"
import { newProjectSchema } from "../schemas"
import type { NewProject } from "../schemas"

const empty: NewProject = { name: "" }

const rejected = (error: unknown) =>
  fieldErrors(error, { name: { name_taken: m.projects_name_taken() } })

export function NewProjectDialog() {
  const [open, setOpen] = useState(false)
  const create = useMutation(createProjectMutation)
  const hydrated = useHydrated()
  const navigate = useNavigate()

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (create.isPending) return
        const mayExist = isUnanswered(create.error)
        if (next && !mayExist) create.reset()
        if (!next && mayExist) void navigate({ to: "/projects" })
        setOpen(next)
      }}
    >
      <DialogTrigger render={<Button disabled={!hydrated} />}>
        <IconPlus aria-hidden="true" data-icon="inline-start" />
        {m.projects_new()}
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{m.projects_new()}</DialogTitle>
        </DialogHeader>
        <NewProjectForm
          create={create}
          onCreated={() => {
            setOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function NewProjectForm({
  create,
  onCreated,
}: {
  create: UseMutationResult<unknown, Error, NewProject>
  onCreated: () => void
}) {
  const [defaultValues] = useState(create.variables ?? empty)
  const navigate = useNavigate()
  const submitted = useRef(empty)
  const fields = useRef<HTMLDivElement>(null)
  const form = useAppForm({
    defaultValues,
    validationLogic,
    validators: {
      onDynamic: newProjectSchema,
      onSubmitAsync: async ({ formApi }) => {
        const value = submitted.current
        try {
          await create.mutateAsync(value)
        } catch (error) {
          const refused = rejected(error)
          return refused && { fields: refused }
        }
        toast.add({ type: "success", title: m.projects_created() })
        const isOpen = fields.current !== null
        if (isOpen && deepEqual(formApi.state.values, value)) {
          onCreated()
          void navigate({ to: "/projects" })
        }
        return undefined
      },
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          create.reset()
          submitted.current = form.state.values
        }}
      >
        <FieldGroup ref={fields}>
          <form.AppField name="name">
            {(field) => (
              <field.TextField label={m.projects_name()} autoComplete="off" />
            )}
          </form.AppField>
          {create.isError && !rejected(create.error) && (
            <FormError
              error={create.error}
              fallback={m.projects_create_failed()}
              unanswered={m.projects_create_unanswered()}
            />
          )}
          <DialogFooter>
            <DialogClose
              disabled={create.isPending}
              render={<Button variant="outline" />}
            >
              {m.projects_cancel()}
            </DialogClose>
            <form.SubmitButton pending={create.isPending}>
              {m.projects_create()}
            </form.SubmitButton>
          </DialogFooter>
        </FieldGroup>
      </form.Form>
    </form.AppForm>
  )
}
