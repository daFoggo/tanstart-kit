# Forms and toasts

## Build a form

`useAppForm` in `src/components/form.tsx` is the one way to build a form. `features/preferences/components/preferences-page.tsx` is the smallest example, and the sign-in form has two fields.

```tsx
const save = useMutation(saveItemMutation)
const hydrated = useHydrated()
const form = useAppForm({
  defaultValues: { name: "" },
  validationLogic,
  validators: { onDynamic: itemSchema },
  onSubmit: ({ value }) => {
    save.mutate(value)
  },
})

return (
  <form.AppForm>
    <form.Form>
      <FieldGroup>
        <form.AppField name="name">
          {(field) => <field.TextField label={m.item_name()} />}
        </form.AppField>
        <Button type="submit" disabled={!hydrated || save.isPending}>
          {m.item_save()}
        </Button>
      </FieldGroup>
    </form.Form>
  </form.AppForm>
)
```

- Pass the schema that the server function validates with. The form checks it to help the user; the server function checks it because anyone can call it.
- `validationLogic` shows errors on the first submit and then follows each change. `Form` moves the focus to the first wrong field.
- Read pending and failure from the mutation. The form state does not know them. `onSubmitCapture={() => { save.reset() }}` on `form.Form` removes the message of the last failure before each attempt. `onSubmitInvalid` is too late: after `onSubmitAsync` it can delete the failure that just arrived.
- Keep the button disabled until `useHydrated()` is true. Before that, a click does nothing or the browser submits the form by itself. The same goes for any button that only works with JavaScript, such as **Sign out**.
- `TextField` keeps what a person or a password manager entered before the page was ready. A new kind of field needs the same: see the `ref` in `TextField`.

## Error messages

Schemas hold no text. `z.config` in `src/components/form.tsx` turns the code of a failed check into a message in the page's language. A check that is not listed there shows "Check this value", so add a line and a message when a form uses a new one.

## Show what the backend rejects

The form cannot know that a name is taken. `features/projects/components/new-project-form.tsx` is the example: send from `onSubmitAsync`, and give the error to `fieldErrors` with a message for each `code` or status you expect:

```tsx
validators: {
  onDynamic: itemSchema,
  onSubmitAsync: async ({ value }) => {
    try {
      await create.mutateAsync(value)
    } catch (error) {
      const fields = fieldErrors(error, { name: { name_taken: m.item_name_taken() } })
      return fields && { fields }
    }
    return undefined
  },
},
```

The field gets the message and the focus, and the user can correct it and send again. A field that the backend names without a known `code` shows "Check this value". When the backend names fields, only those get a message. `fieldErrors` returns `undefined` when no field is at fault: then show a general message next to the form.

## Confirm with a toast

```tsx
save.mutate(value.name, {
  onSuccess: () => {
    toast.add({ type: "success", title: m.preferences_saved() })
  },
})
```

Use a toast only for good news that the user may miss. It disappears, so a failure stays next to the form, in an element with `role="alert"`.

`toast` comes from `@workspace/ui/components/toast`. The root route renders its `Toaster` and gives it the translated labels.
