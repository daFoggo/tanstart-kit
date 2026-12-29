import { useMutation } from "@tanstack/react-query"
import type { UseMutationResult } from "@tanstack/react-query"
import { deepEqual, useHydrated, useNavigate } from "@tanstack/react-router"
import { IconPlus } from "@tabler/icons-react"
import { Button } from "@workspace/ui/components/button"
import {
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  ResponsiveDrawer,
} from "@workspace/ui/components/drawer"
import { FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useRef, useState } from "react"

import { validationLogic } from "@workspace/core/form/create-app-form"
import { ConnectionError } from "@workspace/core/errors/api-error"
import { isUnanswered } from "@workspace/core/form/failure-text"
import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { createProjectMutation } from "../queries"
import { newProjectSchema } from "../schemas"
import type { NewProject } from "../schemas"

const empty: NewProject = { name: "" }

const accidents = new Set(["swipe", "outside-press", "close-watcher"])

const isUnsent = (error: unknown) =>
  error instanceof ConnectionError && error.wasOffline

const rejected = (error: unknown) =>
  fieldErrors<keyof NewProject>(error, {
    name: { name_taken: m.projects_name_taken() },
  })

export function NewProjectDialog() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(empty)
  const [formKey, setFormKey] = useState(0)
  const keepDraft = useRef(false)
  const create = useMutation(createProjectMutation)
  const hydrated = useHydrated()
  const navigate = useNavigate()

  return (
    <ResponsiveDrawer
      open={open}
      onOpenChange={(next, details) => {
        if (create.isPending) {
          details.cancel()
          return
        }
        const mayExist = isUnanswered(create.error)
        if (next) {
          const keep = keepDraft.current || mayExist || isUnsent(create.error)
          keepDraft.current = false
          if (!mayExist && !isUnsent(create.error)) create.reset()
          if (!keep) {
            setDraft(empty)
            setFormKey((count) => count + 1)
          }
        } else {
          keepDraft.current = accidents.has(details.reason)
          if (mayExist) void navigate({ to: "/projects" })
        }
        setOpen(next)
      }}
    >
      <DrawerTrigger render={<Button disabled={!hydrated} />}>
        <IconPlus aria-hidden="true" data-icon="inline-start" />
        {m.projects_new()}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{m.projects_new()}</DrawerTitle>
        </DrawerHeader>
        <NewProjectForm
          key={formKey}
          create={create}
          draft={draft}
          onDraft={setDraft}
          onCreated={() => {
            setOpen(false)
          }}
        />
      </DrawerContent>
    </ResponsiveDrawer>
  )
}

function NewProjectForm({
  create,
  draft,
  onDraft,
  onCreated,
}: {
  create: UseMutationResult<unknown, Error, NewProject>
  draft: NewProject
  onDraft: (draft: NewProject) => void
  onCreated: () => void
}) {
  const [defaultValues] = useState(draft)
  const navigate = useNavigate()
  const submitted = useRef(empty)
  const fields = useRef<HTMLDivElement>(null)
  const form = useAppForm({
    defaultValues,
    validationLogic,
    listeners: {
      onChange: ({ formApi }) => {
        onDraft(formApi.state.values)
      },
    },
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
        <DrawerBody>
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
          </FieldGroup>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose
            disabled={create.isPending}
            render={<Button variant="outline" />}
          >
            {m.projects_cancel()}
          </DrawerClose>
          <form.SubmitButton pending={create.isPending}>
            {m.projects_create()}
          </form.SubmitButton>
        </DrawerFooter>
      </form.Form>
    </form.AppForm>
  )
}
