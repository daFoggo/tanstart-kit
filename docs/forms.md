# Forms and toasts

## Build a form

`useAppForm` in `src/components/form.ts` is the one way to build a form. It is `createAppForm` from `@workspace/core/form/create-app-form` with the messages of the app. In the dashboard, `features/preferences/components/display-name-form.tsx` is the smallest example. The sign-in form of web has two fields.

```tsx
const save = useMutation(saveItemMutation)
const submitted = useRef({ name: "" })
const form = useAppForm({
  defaultValues: { name: "" },
  validationLogic,
  validators: { onDynamic: itemSchema },
  onSubmit: () => {
    save.mutate(submitted.current)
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
      <FieldGroup>
        <form.AppField name="name">
          {(field) => <field.TextField label={m.item_name()} />}
        </form.AppField>
        <form.SubmitButton pending={save.isPending}>
          {m.item_save()}
        </form.SubmitButton>
      </FieldGroup>
    </form.Form>
  </form.AppForm>
)
```

- Pass the schema that the server function validates with. The form checks it to help the user; the server function checks it because anyone can call it.
- `validationLogic` checks on every change. A field shows its error once the visitor leaves it filled, or after a submit. `Form` moves the focus to the first wrong field.
- Send `submitted.current`, not the `value` that the form passes. The check before a submit takes a moment, and `value` holds what was typed in that moment too.
- Read pending and failure from the mutation. The form state does not know them. `save.reset()` in `onSubmitCapture` removes the message of the last failure before each attempt. `onSubmitInvalid` is too late: after `onSubmitAsync` it can delete the failure that just arrived.
- `SubmitButton` is disabled until the page is ready and while `pending`, never for a wrong value. Any other button that only works with JavaScript, such as **Sign out**, needs `disabled={!useHydrated()}` too.
- `TextField` and `PasswordField` keep what a person or a password manager entered before the page was ready. A new kind of field goes into `packages/core/src/form/components/fields.tsx` and needs the same: see the `ref` there.

## Error messages

Schemas hold no text. `createAppForm` turns the code of a failed check into a message in the page's language. A check that is not listed there shows "This value is not accepted. Try another one", so add a line there and [a message](language-and-search.md#write-text) when a form uses a new one.

## Show what the backend rejects

The form cannot know that a name is taken. `features/projects/components/new-project-dialog.tsx` in the dashboard is the example: send from `onSubmitAsync`, and give the error to `fieldErrors` with a message for each `code` or status you expect:

```tsx
validators: {
  onDynamic: itemSchema,
  onSubmitAsync: async () => {
    try {
      await create.mutateAsync(submitted.current)
    } catch (error) {
      const fields = fieldErrors<keyof NewItem>(error, {
        name: { name_taken: m.item_name_taken() },
      })
      return fields && { fields }
    }
    toast.add({ type: "success", title: m.item_saved() })
    return undefined
  },
},
```

Confirm the save there, after `mutateAsync`, and not in `onSubmit`: that one also runs after a failure that names no field.

Name the fields with `keyof` the type of the input. A field that you add later and forget here is then a type error; give one that the backend never rejects `{}`.

The field gets the message and the focus, and the user can correct it and send again. A field that the backend names without a known `code` shows "This value is not accepted. Try another one". When the backend names fields, only those get a message. `fieldErrors` returns `undefined` when no field is at fault: then [show the failure](#show-a-failed-write) next to the form.

## Show a failed write

```tsx
{
  save.isError && (
    <FormError error={save.error} fallback={m.item_save_failed()} />
  )
}
```

`FormError` in `src/components/form-error.tsx` says what helps:

| Failure                                                       | Text                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| 403                                                           | the account cannot do this                                       |
| the browser was offline before sending                        | not sent                                                         |
| no answer: a lost connection, a proxy error, 502, 503 and 504 | it may be saved already, so check first; the text is still there |
| everything else                                               | `fallback`, the form's own text                                  |

Where nothing can be saved twice, such as sign-in or the theme, pass the form's own text as `unanswered` too.

### In a drawer

The drawer stays open while it sends, because closing it would hide a failure. `details.cancel()` in `onOpenChange` puts it back after a swipe, but the browser lets nobody cancel a second Back on Android, so also leave `open` as it is. After a write without an answer, closing opens the list and keeps the text as it last stood in the field: the person looks there and can come back to it. After a write that was not sent because the browser was offline, closing keeps the text too, but stays on the page. After a refused write, the drawer opens empty. A swipe, a press outside and the Back gesture of Android can be an accident and keep the text in any case; "Cancel" and Escape do not. `isUnanswered` from `@workspace/core/form/failure-text` and `wasOffline` of a `ConnectionError` tell these cases apart, and `new-project-dialog.tsx` is the example.

## Confirm with a toast

```tsx
save.mutate(submitted.current.name, {
  onSuccess: () => {
    toast.add({ type: "success", title: m.preferences_saved() })
  },
})
```

Use a toast only for good news that the user may miss. It disappears, so a failure stays next to the form, in an element with `role="alert"`.

`toast` comes from `@workspace/ui/components/toast`. The root route of the dashboard renders its `Toaster` and gives it the translated labels. `apps/web` shows no toast, so it has none: copy that line, its import and the two `toast_` messages when it needs one.
