# Forms and toasts

## Build a form

`useAppForm` in `src/components/form.ts` is the one way to build a form. It is `createAppForm` from `@workspace/core/form/create-app-form` with the messages of the app. This one renames a task on its own page:

`apps/dashboard/src/features/tasks/components/rename-task-form.tsx`:

```tsx
import { useMutation } from "@tanstack/react-query"
import { validationLogic } from "@workspace/core/form/create-app-form"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { toast } from "@workspace/ui/components/toast"
import { useRef } from "react"

import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { renameTaskMutation } from "../queries"
import { newTaskSchema } from "../schemas"
import type { NewTask, Task } from "../schemas"

const rejected = (error: unknown) =>
  fieldErrors<keyof NewTask>(error, {
    name: { name_taken: m.tasks_name_taken() },
  })

export function RenameTaskForm({ task }: { task: Task }) {
  const rename = useMutation(renameTaskMutation)
  const submitted = useRef<NewTask>({ name: "" })
  const form = useAppForm({
    defaultValues: { name: task.name },
    validationLogic,
    validators: {
      onDynamic: newTaskSchema,
      onSubmitAsync: async () => {
        try {
          await rename.mutateAsync({ id: task.id, ...submitted.current })
        } catch (error) {
          const fields = rejected(error)
          return fields && { fields }
        }
        toast.add({ type: "success", title: m.tasks_renamed() })
        return undefined
      },
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          rename.reset()
          submitted.current = form.state.values
        }}
      >
        <Card className="max-w-2xl">
          <CardContent>
            <FieldGroup>
              <form.AppField name="name">
                {(field) => (
                  <field.TextField label={m.tasks_name()} autoComplete="off" />
                )}
              </form.AppField>
              {rename.isError && !rejected(rename.error) && (
                <FormError
                  error={rename.error}
                  fallback={m.tasks_rename_failed()}
                />
              )}
              <Field orientation="horizontal">
                <form.SubmitButton pending={rename.isPending}>
                  {m.tasks_rename()}
                </form.SubmitButton>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
```

- Pass the schema that the server function validates with. The form checks it to help the user; the server function checks it because anyone can call it.
- `validationLogic` checks on every change. A field shows its error once the visitor leaves it filled, or after a submit. `Form` moves the focus to the first wrong field, unless the person has typed since the submit.
- Send `submitted.current`, not the `value` that the form passes. The check before a submit takes a moment, and `value` holds what was typed in that moment too.
- Read pending and failure from the mutation. The form state does not know them. `rename.reset()` in `onSubmitCapture` removes the message of the last failure before each attempt. `onSubmitInvalid` is too late: after `onSubmitAsync` it can delete the failure that just arrived.
- `Form` ignores a submit while another one runs, before your `onSubmitCapture` sees it. Enter held down sends several before the button is disabled.
- `SubmitButton` is disabled until the page is ready and while `pending`, never for a wrong value. Any other button that only works with JavaScript, such as **Sign out**, needs `disabled={!useHydrated()}` too.
- `TextField` and `PasswordField` keep what a person or a password manager entered before the page was ready. [Another kind of field](#add-a-kind-of-field) needs the same.

### Add a kind of field

Write it in `fields.tsx` and name it in `createFormHook`; then every form has it as `field.ChoiceField`. This one offers a few fixed values. It has no input that a person could fill before the page is ready, so instead of the `ref` of `TextField` it stays disabled until then. Give it a default that the schema accepts: then only the backend can refuse it.

Change `packages/core/src/form/components/fields.tsx`:

```diff
   FieldLabel,
+  FieldTitle,
 } from "@workspace/ui/components/field"
@@
 } from "@workspace/ui/components/input-group"
+import {
+  ToggleGroup,
+  ToggleGroupItem,
+} from "@workspace/ui/components/toggle-group"
@@
+export function ChoiceField({
+  label,
+  options,
+}: {
+  label: string
+  options: { value: string; label: string }[]
+}) {
+  const field = useFieldContext<string>()
+  const id = useId()
+  const hydrated = useHydrated()
+  const { errors, isValid } = field.state.meta
+
+  return (
+    <Field data-invalid={!isValid}>
+      <FieldTitle id={id}>{label}</FieldTitle>
+      <ToggleGroup
+        aria-labelledby={id}
+        aria-describedby={isValid ? undefined : `${id}-text`}
+        variant="outline"
+        className="flex-wrap"
+        disabled={!hydrated}
+        value={[field.state.value]}
+        onValueChange={([value]) => {
+          if (value) field.handleChange(value)
+        }}
+      >
+        {options.map((option) => (
+          <ToggleGroupItem
+            key={option.value}
+            value={option.value}
+            aria-invalid={!isValid}
+          >
+            {option.label}
+          </ToggleGroupItem>
+        ))}
+      </ToggleGroup>
+      {!isValid && <FieldError id={`${id}-text`} errors={errors} />}
+    </Field>
+  )
+}
+
 export function PasswordField({
```

Change `packages/core/src/form/create-app-form.ts`:

```diff
 import {
+  ChoiceField,
   PasswordField,
@@
-  fieldComponents: { PasswordField, TextField },
+  fieldComponents: { ChoiceField, PasswordField, TextField },
```

For a long list, [add the stock `Select`](ui.md#add-or-change-a-shared-component) and give it the same `value`, `onValueChange` and `disabled`.

## Error messages

Schemas hold no text. `createAppForm` turns the code of a failed check into a message in the page's language. A check that is not listed there shows "This value is not accepted. Try another one", so add a line there and [a message](language-and-search.md#write-text) when a form uses a new one.

An e-mail that may stay empty keeps its message with a union:

```ts
email: z.union([z.literal(""), z.email().check(z.maxLength(254))]),
```

## Show what the backend rejects

The form cannot know that a name is taken. So send from `onSubmitAsync`, and give the error to `fieldErrors` with a message for each `code` or status you expect, as `rejected` does above. A form that the backend never rejects can send from `onSubmit` instead: return `save.mutateAsync(submitted.current, { onSuccess }).catch(() => undefined)`, and confirm in that `onSuccess`. Never `mutate`, which lint refuses there: it returns at once, and the form takes the next Enter before the button is disabled.

In `onSubmitAsync`, confirm the save after `mutateAsync`, in the same function, and not in `onSubmit`: that one also runs after a failure that names no field.

Name the fields with `keyof` the type of the input. A field that you add later and forget here is then a type error; give one that the backend never rejects `{}`.

The field gets the message, and the focus unless the person has typed meanwhile, and the user can correct it and send again. A field that the backend names without a known `code` shows "This value is not accepted. Try another one". When the backend names fields, only those get a message. `fieldErrors` returns `undefined` when no field is at fault: then [show the failure](#show-a-failed-write) next to the form.

## Show a failed write

`FormError` in `src/components/form-error.tsx` stands next to the button and says what helps:

| Failure                                                       | Text                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| 403                                                           | the account cannot do this                                       |
| the browser was offline before sending                        | not sent                                                         |
| no answer: a lost connection, a proxy error, 502, 503 and 504 | it may be saved already, so check first; the text is still there |
| everything else                                               | `fallback`, the form's own text                                  |

Where nothing can be saved twice, such as sign-in or the theme, pass the form's own text as `unanswered` too.

### In a dialog

`apps/dashboard/src/features/tasks/components/new-task-dialog.tsx`:

```tsx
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
import { ConnectionError } from "@workspace/core/errors/api-error"
import { isUnanswered } from "@workspace/core/form/failure-text"
import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { createTaskMutation } from "../queries"
import { newTaskSchema } from "../schemas"
import type { NewTask } from "../schemas"

const empty: NewTask = { name: "" }

const keepsText = (error: unknown) =>
  isUnanswered(error) || (error instanceof ConnectionError && error.wasOffline)

const rejected = (error: unknown) =>
  fieldErrors<keyof NewTask>(error, {
    name: { name_taken: m.tasks_name_taken() },
  })

export function NewTaskDialog() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(empty)
  const [formKey, setFormKey] = useState(0)
  const keepDraft = useRef(false)
  const create = useMutation(createTaskMutation)
  const hydrated = useHydrated()
  const navigate = useNavigate()

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (create.isPending) {
          details.cancel()
          return
        }
        if (next) {
          const keep = keepDraft.current || keepsText(create.error)
          keepDraft.current = false
          if (!keepsText(create.error)) create.reset()
          if (!keep) {
            setDraft(empty)
            setFormKey((count) => count + 1)
          }
        } else {
          keepDraft.current = details.reason === "outside-press"
          if (isUnanswered(create.error)) void navigate({ to: "/tasks" })
        }
        setOpen(next)
      }}
    >
      <DialogTrigger render={<Button disabled={!hydrated} />}>
        <IconPlus aria-hidden="true" data-icon="inline-start" />
        {m.tasks_new()}
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{m.tasks_new()}</DialogTitle>
        </DialogHeader>
        <NewTaskForm
          key={formKey}
          create={create}
          draft={draft}
          onDraft={setDraft}
          onCreated={() => {
            setOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function NewTaskForm({
  create,
  draft,
  onDraft,
  onCreated,
}: {
  create: UseMutationResult<unknown, Error, NewTask>
  draft: NewTask
  onDraft: (draft: NewTask) => void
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
      onDynamic: newTaskSchema,
      onSubmitAsync: async ({ formApi }) => {
        const value = submitted.current
        try {
          await create.mutateAsync(value)
        } catch (error) {
          const refused = rejected(error)
          return refused && { fields: refused }
        }
        toast.add({ type: "success", title: m.tasks_created() })
        const isOpen = fields.current !== null
        if (isOpen && deepEqual(formApi.state.values, value)) {
          onCreated()
          void navigate({ to: "/tasks" })
        }
        return undefined
      },
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          if (!keepsText(create.error)) create.reset()
          submitted.current = form.state.values
        }}
      >
        <div className="grid gap-4">
          <FieldGroup ref={fields}>
            <form.AppField name="name">
              {(field) => (
                <field.TextField label={m.tasks_name()} autoComplete="off" />
              )}
            </form.AppField>
            {create.isError && !rejected(create.error) && (
              <FormError
                error={create.error}
                fallback={m.tasks_create_failed()}
                unanswered={m.tasks_create_unanswered()}
              />
            )}
          </FieldGroup>
          <DialogFooter>
            <DialogClose
              disabled={create.isPending}
              render={<Button variant="outline" />}
            >
              {m.tasks_cancel()}
            </DialogClose>
            <form.SubmitButton pending={create.isPending}>
              {m.tasks_create()}
            </form.SubmitButton>
          </DialogFooter>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
```

- The dialog stays open while it sends, because closing it would hide a failure: `details.cancel()` in `onOpenChange` refuses.
- After a write without an answer, closing opens the list and keeps the text as it last stood in the field: the person looks there and can come back to it. `isUnanswered` tells this case.
- After a write that was not sent because the browser was offline, closing keeps the text too, but stays on the page. `wasOffline` of a `ConnectionError` tells this one.
- After a refused write, the dialog opens empty.
- A press outside can be an accident and keeps the text in any case; "Cancel" and Escape do not.
- After a save, the dialog closes and the list opens, unless the person has typed something else meanwhile or has left.

## Confirm with a toast

`toast.add({ type: "success", title: m.tasks_renamed() })` confirms a write.

Use a toast only for good news that the user may miss. It disappears, so a failure stays next to the form, in an element with `role="alert"`. So our `Toaster` draws an icon for `success` alone; a toast with an action shows its button.

`toast` comes from `@workspace/ui/components/toast`. The root route of the dashboard renders `Toaster` from `@workspace/ui/custom/toaster` and gives it the translated labels. `apps/web` shows no toast, so it has none: copy that line, its import and the two `toast_` messages when it needs one.
